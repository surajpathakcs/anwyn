// The list of countries: open or not, what's searched for, and which row the keys are on.
import { useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { followAnchor } from "../internal/follow-anchor";
import { watchOutside } from "../internal/outside";
import { place } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { seen, watchSeen } from "../internal/seen";
import { whenStill } from "../internal/still";
import { search, withFavourites, type Choice } from "./choices";

const GAP = 6;
/** With less room than this above and below, it lies over the field. */
const LEAST = 240;
const PAGE = 8;
const STEPS: Record<string, number | undefined> = { ArrowDown: 1, ArrowUp: -1, PageDown: PAGE, PageUp: -PAGE };

interface Options {
  box: RefObject<HTMLElement | null>;
  button: RefObject<HTMLButtonElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  /** What's typed into when it opens. */
  query: RefObject<HTMLInputElement | null>;
  choices: readonly Choice[];
  favorites: readonly string[];
  current: string;
  onPick: (id: string) => void;
  /** Where the focus goes after Tab: on to the number. */
  onPast: () => void;
}

export interface Picker {
  phase: "closed" | "open" | "leaving";
  text: string;
  /** The rows, the favorites apart. */
  first: readonly Choice[];
  rest: readonly Choice[];
  active: string | undefined;
  toggle: (byFinger: boolean) => void;
  type: (text: string) => void;
  point: (id: string) => void;
  pick: (id: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export function usePicker(options: Options): Picker {
  const { box, button, panel, query, choices, favorites, current } = options;
  const [phase, setPhase] = useState<Picker["phase"]>("closed");
  const [text, setText] = useState("");
  const [pointed, setPointed] = useState<string | null>(null);
  const byFinger = useRef(false);
  const now = useLatest(options);

  const isSearching = text.trim() !== "";
  const [first, rest] = isSearching ? [[], search(choices, text)] : withFavourites(choices, favorites);
  const rows = [...first, ...rest];
  const wanted = pointed ?? (isSearching ? undefined : current);
  const active = rows.find((row) => row.id === wanted)?.id ?? rows.at(0)?.id;

  const close = (): void => setPhase((was) => (was === "open" ? "leaving" : was));
  const goBack = (): void => {
    close();
    button.current?.focus({ preventScroll: true });
  };
  const pick = (id: string): void => {
    close();
    now.current.onPick(id);
  };
  const verbs = useLatest({ close, goBack });

  const isHere = phase !== "closed";
  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (!isHere || !el) return;
    if ("showPopover" in el) el.showPopover();
    return () => {
      if ("hidePopover" in el && el.isConnected) el.hidePopover();
    };
  }, [isHere, panel]);

  const isOpen = phase === "open";
  useIsoLayoutEffect(() => {
    const [el, anchor] = [panel.current, box.current];
    if (!isOpen || !el || !anchor) return;
    // Before it's laid: its height doesn't hang on this, and a finger isn't asking for the keyboard.
    (byFinger.current ? el : (query.current ?? el)).focus({ preventScroll: true });
    let isOver = false;
    const lay = (): void => {
      if (isOver) return;
      const view = seen();
      const over = anchor.getBoundingClientRect();
      el.style.width = `${Math.min(over.width, view.width - 16)}px`;
      // As tall as it was at first, so it stays on its side while a search makes it shorter.
      const wanted = 20 * (parseFloat(getComputedStyle(el).fontSize) || 16);
      const spot = place({
        anchor: { left: over.left, top: over.top - view.top, width: over.width, height: over.height },
        size: { width: el.offsetWidth, height: wanted },
        view,
        side: "bottom",
        align: "start",
        gap: GAP,
        least: LEAST,
        rtl: false,
      });
      const foot = spot.top + Math.min(wanted, spot.room);
      el.style.setProperty("--anwyn-phone-room", `${spot.room}px`);
      el.style.left = `${spot.left}px`;
      el.style.top = spot.side === "top" ? "auto" : `${view.top + spot.top}px`;
      el.style.bottom = spot.side === "top" ? `${window.innerHeight - view.top - foot}px` : "auto";
      el.dataset.anwynSide = spot.side;
    };
    const unfollow = followAnchor({ anchor, panel: el, lay, onAway: () => verbs.current.close() });
    const unsee = watchSeen(lay);
    const unwatch = watchOutside({
      inside: () => [el, button.current],
      onLeave: () => verbs.current.close(),
      onEscape: (event) => {
        event.preventDefault();
        verbs.current.goBack();
      },
    });
    return () => {
      isOver = true;
      unfollow();
      unsee();
      unwatch();
    };
  }, [isOpen, panel, box, button, query, verbs]);

  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (phase !== "leaving" || !el) return;
    let isCurrent = true;
    const gone = (): void => {
      if (!isCurrent) return;
      // Closed from outside, with the focus still in what is about to go.
      if (el.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
      setPhase("closed");
    };
    if ("getAnimations" in el) void whenStill(el).then(gone);
    else gone();
    return () => {
      isCurrent = false;
    };
  }, [phase, panel, button]);

  return {
    phase,
    text,
    first,
    rest,
    active,
    toggle: (finger) => {
      if (phase === "open") {
        close();
        return;
      }
      byFinger.current = finger;
      setText("");
      setPointed(null);
      setPhase("open");
    },
    type: (next) => {
      setText(next);
      setPointed(null);
    },
    point: setPointed,
    pick,
    onKeyDown: (event) => {
      if (event.nativeEvent.isComposing) return;
      const steps = STEPS[event.key];
      const at = rows.findIndex((row) => row.id === active);
      if (steps !== undefined) {
        const to = Math.max(0, Math.min(rows.length - 1, at + steps));
        // One step past the end comes round to the start.
        const round = Math.abs(steps) === 1 && to === at ? (steps > 0 ? 0 : rows.length - 1) : to;
        if (rows.length) setPointed(rows[round].id);
      } else if (event.key === "Enter") {
        // Here it never sends the form.
        if (active !== undefined) pick(active);
      } else if (event.key === "Escape") {
        goBack();
        event.stopPropagation(); // a dialog around it stays open
      } else if (event.key === "Tab") {
        if (event.shiftKey) goBack();
        else {
          close();
          now.current.onPast();
        }
      } else return;
      event.preventDefault();
    },
  };
}
