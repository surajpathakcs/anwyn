// One stop for the Tab key: arrows walk the words, Backspace takes the last filter, and the focus is never lost.
import { useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { moveTo } from "../internal/tab-keys";
import type { Filter } from "./types";
import { contentOf } from "./verbs";

export const ADD = "+add";
const CLEAR = "+clear";
export const ENDS = { add: ADD, clear: CLEAR };

export interface Spot {
  id: string;
  part: string;
}

interface Options {
  row: RefObject<HTMLDivElement | null>;
  filters: readonly Filter[];
  onRemove: (id: string) => void;
  onMark: (filter: Filter) => void;
  onUndo: () => void;
  /** Typed on the button that adds. */
  onType: (letter: string) => void;
}

const spotOf = (el: HTMLElement): Spot | null => {
  const id = el.closest<HTMLElement>("[data-anwyn-id]")?.dataset.anwynId;
  return id === undefined ? null : { id, part: el.dataset.anwynPart ?? "" };
};

/** Scrolls the row, where it goes sideways, until the filter is clear of the button that stays at its end. */
function bringIn(row: HTMLElement | null, chip: HTMLElement | undefined, add: HTMLElement | undefined): void {
  if (!row || !chip || !add || row.scrollWidth <= row.clientWidth) return;
  const [box, own, end] = [row, chip, add].map((el) => el.getBoundingClientRect());
  const isRtl = getComputedStyle(row).direction === "rtl";
  const from = isRtl ? box.left + end.width : box.left;
  const to = isRtl ? box.right : box.right - end.width;
  const over = { left: own.left - 4 - from, right: own.right + 4 - to };
  // One that's too wide shows its start.
  const isWide = own.width + 8 > to - from;
  const by = isWide ? (isRtl ? over.right : over.left) : over.left < 0 ? over.left : Math.max(0, over.right);
  if (by !== 0) row.scrollBy({ left: by, behavior: prefersReducedMotion() ? "instant" : "smooth" });
}

export function useRow({ row, filters, onRemove, onMark, onUndo, onType }: Options) {
  const [stop, setStop] = useState<Spot | null>(null);
  const [marked, setMarked] = useState<string | null>(null);
  /** What has the focus, and where among the filters it is. */
  const held = useRef<(Spot & { index: number }) | null>(null);
  const isPointed = useRef(false);

  const thing = (id: string): HTMLElement | undefined =>
    [...(row.current?.querySelectorAll<HTMLElement>("[data-anwyn-id]") ?? [])].find((el) => el.dataset.anwynId === id);
  /** The word, or the nearest to it that's there. */
  const wordAt = ({ id, part }: Spot): HTMLElement | null => {
    const el = thing(id);
    if (!el || el.matches("button")) return el ?? null;
    return el.querySelector<HTMLElement>(`button[data-anwyn-part="${part}"]`) ?? el.querySelector("button");
  };
  const focusOn = (spot: Spot | null): void => {
    const el = (spot && wordAt(spot)) ?? thing(ADD);
    if (!el) return;
    focusBack(el, isPointed.current);
    if ("scrollIntoView" in Element.prototype) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  useIsoLayoutEffect(() => {
    const last = held.current;
    const at = document.activeElement;
    if (!last || (at !== null && at !== document.body)) return;
    // What had it is gone. Whatever took its place has it now, or the one before.
    const index = filters.findIndex(({ id }) => id === last.id);
    const near = filters.at(Math.min(index >= 0 ? index : last.index, filters.length - 1));
    focusOn(near ? { id: near.id, part: last.part } : null);
  });

  const isShown = useRef<string[] | null>(null);
  useIsoLayoutEffect(() => {
    const was = isShown.current;
    isShown.current = filters.map((one) => contentOf([one]));
    const news = was && filters.filter((_, i) => !was.includes(isShown.current?.[i] ?? "")).at(-1);
    if (news) bringIn(row.current, thing(news.id), thing(ADD));
  });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    isPointed.current = false;
    const { key, target, currentTarget } = event;
    if (event.defaultPrevented || !(target instanceof HTMLElement)) return;
    const spot = spotOf(target);
    if (!spot || target.closest("[data-anwyn-id]")?.parentElement !== currentTarget) return;
    const wasMarked = marked;
    if (key !== "Backspace") setMarked(null);

    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && key.toLowerCase() === "z") onUndo();
    else if (event.ctrlKey || event.metaKey || event.altKey) return;
    else if (key === "Backspace" || key === "Delete") {
      if (filters.some(({ id }) => id === spot.id)) {
        if (!event.repeat) onRemove(spot.id);
      } else if (key === "Backspace" && spot.id === ADD) {
        const last = filters.at(-1);
        if (!last || event.repeat) return;
        if (wasMarked === last.id) {
          setMarked(null);
          onRemove(last.id);
        } else {
          setMarked(last.id);
          onMark(last);
        }
      } else return;
    } else if (spot.id === ADD && key.length === 1 && key !== " " && !event.nativeEvent.isComposing) onType(key);
    else {
      const words = [...currentTarget.querySelectorAll<HTMLElement>("[data-anwyn-id] button, button[data-anwyn-id]")];
      const rtl = getComputedStyle(currentTarget).direction === "rtl";
      const to = moveTo(key, words.indexOf(target), words.length, rtl);
      if (to === null) return;
      words[to]?.focus();
    }
    event.preventDefault();
  };

  return {
    marked,
    stop,
    thing,
    wordAt,
    focusOn,
    handlers: {
      onKeyDown,
      onPointerDown: (): void => {
        isPointed.current = true;
        setMarked(null);
      },
      onFocus: ({ target }: FocusEvent<HTMLElement>): void => {
        const spot = spotOf(target);
        if (!spot) return;
        held.current = { ...spot, index: filters.findIndex(({ id }) => id === spot.id) };
        setStop(spot);
      },
      onBlur: (): void => {
        held.current = null;
        setMarked(null);
      },
    },
  };
}
