// The board's state and verbs: moving by key or pointer, and saying what happened.
import {
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { press } from "../internal/press";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { createDrag, type Drag } from "./drag";
import { cardOf, createFlights, type Flights } from "./flight";
import { find, moved, step, type Place } from "./landing";
import type { BoardProps, BoardLabels } from "./types";

/** Things on a card that keep their own presses. */
const OWN = "a, button, input, textarea, select, label, summary, audio, video, [contenteditable], [role=button]";
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

type Told = "lifted" | "moved" | "dropped" | "returned" | "refused";

export interface CardHandlers {
  onPointerDown: (event: PointerEvent<HTMLLIElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLLIElement>) => void;
  onBlur: (event: FocusEvent<HTMLLIElement>) => void;
  onClick: (event: MouseEvent<HTMLLIElement>) => void;
}

export function useBoard<T>(
  props: Pick<BoardProps<T>, "columns" | "onColumnsChange" | "onOpen" | "nameOf"> & { keyOf: (card: T) => string },
  say: Required<BoardLabels>,
  track: RefObject<HTMLDivElement | null>,
  layer: RefObject<HTMLDivElement | null>,
) {
  const latest = useLatest(props);
  const [heard, setHeard] = useState("");
  /** The card lifted by key, and where it was. */
  const [lifted, setLifted] = useState<{ key: string; home: Place } | null>(null);
  const flights = useRef<Flights | null>(null);
  const drag = useRef<Drag | null>(null);
  const off = useRef<(() => void) | null>(null);
  /** True while a move takes the focused card out of the page and back. */
  const moving = useRef(false);
  const order = JSON.stringify(props.columns.map((c) => [c.id, c.cards.map(props.keyOf)]));

  useIsoLayoutEffect(() => {
    if (!track.current || !layer.current) return;
    const own = createFlights(track.current, layer.current);
    flights.current = own;
    return () => {
      off.current?.();
      drag.current?.release();
      drag.current = null;
      own.dispose();
    };
  }, [track, layer]);

  useIsoLayoutEffect(() => {
    // Changed from outside while a card is in hand: what was measured no longer holds.
    const held = drag.current;
    if (held) {
      off.current?.();
      drag.current = null;
      held.release();
      held.land();
    }
    flights.current?.update();
  }, [order]);

  const tell = (what: Told, key: string): void => {
    const { columns, keyOf, nameOf } = latest.current;
    const at = find(columns, key, keyOf);
    if (!at) return;
    const column = columns[at.column];
    setHeard(say[what](nameOf(column.cards[at.index]), column.title, at.index + 1, column.cards.length));
  };

  /** Asks for the card to be put at `to`. False when the board stays as it was. */
  const put = (key: string, to: Place): boolean => {
    const { columns, onColumnsChange, keyOf } = latest.current;
    const from = find(columns, key, keyOf);
    if (!from || (from.column === to.column && from.index === to.index)) return true;
    flushSync(() =>
      onColumnsChange(moved(columns, from, to), {
        card: key,
        from: columns[from.column].id,
        to: columns[to.column].id,
        index: to.index,
      }),
    );
    const now = find(latest.current.columns, key, latest.current.keyOf);
    return now?.column === to.column && now.index === to.index;
  };

  const byKey = (key: string, to: Place, then: Told): void => {
    moving.current = true;
    flights.current?.measure();
    const taken = put(key, to);
    const card = track.current && cardOf(track.current, key);
    card?.focus({ preventScroll: true });
    if (card && "scrollIntoView" in card) card.scrollIntoView({ block: "nearest", inline: "nearest" });
    moving.current = false;
    tell(taken ? then : "refused", key);
  };

  /** True for a press or key that belongs to something on the card. */
  const onInner = (card: HTMLElement, target: EventTarget): boolean => {
    const inner = (target as Element).closest(OWN);
    return !card.contains(target as Node) || (inner !== null && card.contains(inner));
  };

  const open = (key: string): void => {
    const { columns, onOpen, keyOf } = latest.current;
    const at = find(columns, key, keyOf);
    if (at) onOpen?.(columns[at.column].cards[at.index]);
  };

  const onPointerDown = (event: PointerEvent<HTMLLIElement>): void => {
    const card = event.currentTarget;
    if (event.button !== 0 || drag.current || onInner(card, event.target)) return;
    card.setAttribute("data-anwyn-pointed", "");
    off.current?.();
    off.current = press(event, {
      lift(x, y) {
        // A card still being written is kept first, so that what gets measured holds.
        const writing = document.activeElement;
        if (writing instanceof HTMLTextAreaElement && writing.closest(".anwyn-board-writer")) writing.blur();
        if (!track.current || !flights.current || !card.isConnected) return;
        setLifted(null);
        drag.current = createDrag(track.current, card, flights.current, { x, y });
      },
      move: (x, y) => drag.current?.move(x, y),
      end(keep) {
        const held = drag.current;
        if (!held) return;
        drag.current = null;
        const to = held.release();
        const taken = keep && to ? put(held.key, to) : true;
        flights.current?.settle();
        held.land();
        tell(!keep || !to ? "returned" : taken ? "dropped" : "refused", held.key);
      },
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>): void => {
    const card = event.currentTarget;
    card.removeAttribute("data-anwyn-pointed");
    if (event.target !== card) return;
    const { columns, keyOf } = latest.current;
    const key = card.dataset.key ?? "";
    const at = find(columns, key, keyOf);
    if (!at) return;
    const up = lifted?.key === key;
    if (event.key === " " || event.key === "Enter") {
      if (!up && event.key === "Enter") {
        if (!latest.current.onOpen) return;
        event.preventDefault();
        if (!event.repeat) open(key);
        return;
      }
      event.preventDefault();
      setLifted(up ? null : { key, home: at });
      tell(up ? "dropped" : "lifted", key);
    } else if (event.key === "Escape" && up) {
      event.preventDefault();
      event.stopPropagation();
      setLifted(null);
      byKey(key, lifted.home, "returned");
    } else if (event.key in ARROWS) {
      event.preventDefault();
      const [sideways, down] = ARROWS[event.key];
      const across = getComputedStyle(card).direction === "rtl" ? -sideways : sideways;
      if (up) {
        const to = step(columns, at, across, down);
        if (to) byKey(key, to, "moved");
        return;
      }
      // Not lifted: go from card to card, over any empty column.
      let column = at.column + across;
      while (across !== 0 && columns.at(column)?.cards.length === 0 && column >= 0) column += across;
      if (column < 0 || column >= columns.length) return;
      const { cards } = columns[column];
      const next = cards.at(across === 0 ? at.index + down : Math.min(at.index, cards.length - 1));
      if (next !== undefined && at.index + down >= 0 && track.current) cardOf(track.current, keyOf(next))?.focus();
    }
  };

  const onBlur = (event: FocusEvent<HTMLLIElement>): void => {
    const key = event.currentTarget.dataset.key ?? "";
    if (moving.current || event.target !== event.currentTarget || lifted?.key !== key) return;
    setLifted(null);
    tell("dropped", key);
  };

  // A drag's own click never gets here: press swallows it.
  const onClick = (event: MouseEvent<HTMLLIElement>): void => {
    const card = event.currentTarget;
    if (!event.defaultPrevented && !onInner(card, event.target)) open(card.dataset.key ?? "");
  };

  const handlers: CardHandlers = { onPointerDown, onKeyDown, onBlur, onClick };
  return { heard, announce: setHeard, lifted: lifted?.key, handlers };
}
