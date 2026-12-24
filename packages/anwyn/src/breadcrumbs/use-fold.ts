// Folds the crumbs that don't fit, before they're drawn, and slides the rest to their new places.
import { useEffect, useRef, useState, type FocusEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { fold } from "./fold";

const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

interface Parts {
  crumbs: HTMLElement[];
  more: HTMLElement | null;
}
const partsOf = (list: HTMLElement): Parts => ({
  crumbs: [...list.querySelectorAll<HTMLElement>(":scope > [data-anwyn-crumb]")],
  more: list.querySelector<HTMLElement>(":scope > .anwyn-crumbs-more"),
});

const folds = (el: Element): boolean => el.hasAttribute("inert");

/** The least of the last crumb, as a share of the room, before the first gives way too. */
const LEAST = 0.4;

/** How many must fold in the room there is. Tells the root how wide it would like to be, too. */
function measure(list: HTMLElement): number {
  const { crumbs, more } = partsOf(list);
  const wide = (el: Element | null): number => el?.getBoundingClientRect().width ?? 0;
  // For a moment every crumb is as wide as its words.
  list.setAttribute("data-anwyn-measuring", "");
  const widths = crumbs.map(wide);
  const dots = wide(more);
  list.removeAttribute("data-anwyn-measuring");
  const room = wide(list);
  // All of these are as drawn. Something around it may be scaled, so the wish is put back in its own pixels.
  const full = widths.reduce((sum, width) => sum + width, 0) * (room > 0 ? list.offsetWidth / room : 1);
  list.parentElement?.style.setProperty("--anwyn-crumbs-full", `${Math.ceil(full) + 1}px`);
  const folded = fold(widths, dots, room);
  // When not even that much of the last fits beside it, a first crumb with a picture makes do with that.
  const least = Math.min(widths.at(-1) ?? 0, room * LEAST);
  list.style.setProperty("--anwyn-crumbs-least", `${room > 0 ? (least * list.offsetWidth) / room : 0}px`);
  const ends = widths.length > 1 ? widths[0] + least + (folded > 0 ? dots : 0) : 0;
  list.toggleAttribute("data-anwyn-tight", folded >= widths.length - 2 && ends > room + 0.5);
  return folded;
}

/** How far each one that shows is from the line's start, as it's drawn now. */
function places(list: HTMLElement): Map<Element, number> {
  const rtl = getComputedStyle(list).direction === "rtl";
  const box = list.getBoundingClientRect();
  const { crumbs, more } = partsOf(list);
  const found = new Map<Element, number>();
  for (const el of [...crumbs, more]) {
    if (!el || folds(el)) continue;
    const at = el.getBoundingClientRect();
    found.set(el, rtl ? box.right - at.right : at.left - box.left);
  }
  return found;
}

/** Moves everything from where it was. What's new comes out of the dots, and what's folded goes into them. */
function slide(list: HTMLElement, was: Map<Element, number>, now: Map<Element, number>): Animation[] {
  if (was.size === 0 || prefersReducedMotion()) return [];
  const way = getComputedStyle(list).direction === "rtl" ? -1 : 1;
  const { crumbs, more } = partsOf(list);
  const dots = more ? (now.get(more) ?? was.get(more)) : undefined;
  const moves: Animation[] = [];
  const move = (el: Element, frames: PropertyIndexedKeyframes, duration: number): void => {
    moves.push(el.animate(frames, { duration, easing: EASE }));
  };
  for (const el of [...crumbs, more]) {
    if (!el) continue;
    const from = was.get(el);
    const to = now.get(el);
    if (to === undefined) {
      if (from === undefined || dots === undefined) continue;
      move(
        el,
        {
          translate: [`${from * way}px`, `${dots * way}px`],
          opacity: [1, 0],
          visibility: ["visible", "visible"],
        },
        160,
      );
    } else if (from === undefined) {
      const start = dots === undefined || el === more ? -8 : dots - to;
      move(el, { translate: [`${start * way}px`, "0"], opacity: [0, 1] }, 280);
    } else if (Math.abs(from - to) > 0.5) {
      move(el, { translate: [`${(from - to) * way}px`, "0"] }, 280);
    }
  }
  return moves;
}

/** Says a crumb's words in full when they're cut short. */
function name(list: HTMLElement): void {
  for (const el of partsOf(list).crumbs) {
    const words = el.querySelector(".anwyn-crumbs-words");
    if (words && !folds(el) && words.scrollWidth > words.clientWidth + 1) el.title = words.textContent;
    else el.removeAttribute("title");
  }
}

interface Fold {
  folded: number;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: () => void;
}

/** The number of crumbs in "…", and what keeps the focus on the line. `words` is anything that changes when the crumbs do. */
export function useFold(ref: RefObject<HTMLElement | null>, words: string): Fold {
  const [folded, setFolded] = useState(0);
  const looking = useRef(false);
  const held = useRef<{ el: HTMLElement; url: string } | null>(null);
  const was = useRef(new Map<Element, number>());
  const moves = useRef<Animation[]>([]);

  useIsoLayoutEffect(() => {
    const list = ref.current;
    if (list) setFolded(measure(list));
  }, [ref, words]);

  useIsoLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    for (const move of moves.current) move.cancel();
    const now = places(list);
    moves.current = slide(list, was.current, now);
    was.current = now;
    list.setAttribute("data-anwyn-placed", "");
    name(list);
  }, [ref, words, folded]);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const look = (): void => {
      const next = measure(list);
      const held = document.activeElement;
      was.current = places(list);
      looking.current = true;
      flushSync(() => setFolded(next));
      looking.current = false;
      name(list);
      // The focus goes along: into the dots with a crumb that folds, and out of them with the first that unfolds.
      const from = held?.closest<HTMLElement>("li");
      if (!from || !folds(from) || !list.contains(from)) return;
      const { crumbs, more } = partsOf(list);
      const heir = more && folds(more) ? crumbs.slice(1) : [more];
      heir
        .map((el) => el?.querySelector<HTMLElement>("a, button"))
        .find((el) => el)
        ?.focus({ preventScroll: true });
    };
    const watch = new ResizeObserver(look);
    watch.observe(list);
    // A typeface that arrives late makes them wider.
    for (const el of partsOf(list).crumbs) watch.observe(el);
    return () => {
      watch.disconnect();
      list.removeAttribute("data-anwyn-placed");
    };
  }, [ref, words]);

  // The trail changed and took what had the focus with it. After a real change of page, the focus is the router's.
  useIsoLayoutEffect(() => {
    const was = held.current;
    if (looking.current || !was || (was.el.isConnected && !was.el.closest("[inert]"))) return;
    held.current = null;
    const active = document.activeElement;
    if (location.href !== was.url || (active !== was.el && active !== document.body)) return;
    ref.current
      ?.querySelector<HTMLElement>('[data-anwyn-crumb="last"] > .anwyn-crumbs-crumb')
      ?.focus({ preventScroll: true });
  });

  return {
    folded,
    onFocus: (event) => {
      held.current = { el: event.target, url: location.href };
    },
    // React keeps quiet about a blur while it removes what had the focus.
    onBlur: () => {
      held.current = null;
    },
  };
}
