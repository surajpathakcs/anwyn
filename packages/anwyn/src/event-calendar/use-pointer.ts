// Mouse and finger: carrying events, pulling their edges, drawing new ones, and plain presses.
import { useEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { press } from "../internal/press";
import { useLatest } from "../internal/ref";
import { createCarry, type Carry, type Held } from "./carry";
import type { Item } from "./items";
import { drawnDays, hourFrom, pressed, type Rules } from "./move";
import { DAY, writeStamp, type Span } from "./stamps";
import { surfaceOf } from "./surface";
import type { TimeWords } from "./time-words";
import type { EventCalendarProps } from "./types";
import type { Moves } from "./use-moves";

export interface PointerContext {
  items: readonly Item[];
  rules: Rules;
  words: TimeWords;
  moves: Moves;
  onMove: EventCalendarProps["onMove"];
  onCreate: EventCalendarProps["onCreate"];
  onOpen: EventCalendarProps["onOpen"];
  /** Opens a day in a view of its own. */
  openDay: (day: number) => void;
}

const closest = (target: EventTarget, selector: string): HTMLElement | null =>
  (target as Element).closest<HTMLElement>(selector);

export function usePointer(
  context: PointerContext,
  body: RefObject<HTMLDivElement | null>,
  layer: RefObject<HTMLDivElement | null>,
) {
  const latest = useLatest(context);
  const carry = useRef<Carry | null>(null);
  const off = useRef<(() => void) | null>(null);
  /** The event that's flying home by itself, which needn't glide too. */
  const flying = useRef<string | null>(null);

  useEffect(
    () => () => {
      off.current?.();
      carry.current?.dispose();
      carry.current = null;
    },
    [],
  );

  const create = (span: Span, allDay: boolean): void =>
    latest.current.onCreate?.({ start: writeStamp(span.start, allDay), end: writeStamp(span.end, allDay) });

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    const { target } = event;
    const area = closest(target, "[data-area]");
    if (event.button !== 0 || carry.current || !area || closest(target, "button, [data-open]")) return;
    const chip = closest(target, "[data-id]");
    const item = chip ? latest.current.items.find((one) => one.id === chip.dataset.id) : undefined;
    if (chip) {
      (chip.dataset.stop === undefined ? body.current : chip)?.setAttribute("data-anwyn-pointed", "");
      if (!item || item.event.locked || !latest.current.onMove) return;
    } else if (!latest.current.onCreate) return;

    const edge = closest(target, "[data-edge]")?.dataset.edge;
    const hours = area.dataset.area === "hours";
    const held: Held = item
      ? {
          id: item.id,
          title: item.event.title,
          tone: item.event.tone ?? "neutral",
          span: { start: item.start, end: item.end },
          allDay: item.allDay,
          part: edge === "start" || edge === "end" ? edge : "all",
        }
      : { id: null, title: "", tone: "neutral", span: { start: 0, end: 0 }, allDay: !hours, part: "all" };

    off.current?.();
    off.current = press(event, {
      lift(x, y) {
        if (!body.current || !layer.current || !area.isConnected) return;
        carry.current = createCarry({
          body: body.current,
          layer: layer.current,
          area,
          chip: chip?.isConnected ? chip : null,
          held,
          start: { x, y },
          rules: latest.current.rules,
          write: (span, over) =>
            over === "hours" ? latest.current.words.brief(span, false) : latest.current.words.held(span, held.allDay),
        });
      },
      move: (x, y) => carry.current?.move(x, y),
      end(keep) {
        const own = carry.current;
        if (!own) return;
        carry.current = null;
        const to = own.release();
        if (!item) {
          if (keep && to) create(to, held.allDay);
          own.land();
          return;
        }
        const { moves, items } = latest.current;
        // The app took it away meanwhile: there's nothing to move, and nothing to say.
        if (!items.some((one) => one.id === item.id)) {
          own.land();
          return;
        }
        flying.current = item.id;
        const kept = keep && to ? moves.settle(item, to) : null;
        flying.current = null;
        own.land();
        moves.tell(kept === null ? "returned" : kept ? "dropped" : "refused", item, kept && to ? to : item);
      },
    });
  };

  // A drag's own click never gets here: press swallows it.
  const onClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented) return;
    const { items, onOpen, rules, openDay } = latest.current;
    const { target } = event;
    const day = closest(target, "[data-open]");
    if (day) {
      openDay(Number(day.dataset.open));
      return;
    }
    const chip = closest(target, "[data-id]");
    if (chip) {
      const item = items.find((one) => one.id === chip.dataset.id);
      if (item) onOpen?.(item.event);
      return;
    }
    const area = closest(target, "[data-area]");
    if (!area) return;
    // A screen reader presses the empty time itself, not a point on it.
    const stop = closest(target, "[data-stop]")?.dataset.stop ?? "";
    const known = Number(stop.slice(2));
    if (stop.startsWith("s:")) create(hourFrom(known, rules.hours), false);
    else if (stop && event.detail === 0) create(drawnDays(known, known), true);
    else {
      const spot = surfaceOf(area).at(event.clientX, event.clientY);
      if (area.dataset.area === "hours") create(pressed(spot.day * DAY + spot.minute, rules.step, rules.hours), false);
      else create(drawnDays(spot.day, spot.day), true);
    }
  };

  return { onPointerDown, onClick, create, carry, flying };
}
