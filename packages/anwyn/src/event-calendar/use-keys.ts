// The keyboard: going about in the calendar, and carrying an event with the arrows.
import type { FocusEvent, KeyboardEvent, RefObject } from "react";
import { isRtl } from "./find";
import type { Item } from "./items";
import { byDays, drawnDays, hourFrom, lengthened, same, seenOn, stepped, type Rules } from "./move";
import { shownDay, turned } from "./range";
import { DAY, dayOf, minuteOf, type Span } from "./stamps";
import { moveStop, type Aim, type Stops } from "./stops";
import type { EventCalendarProps } from "./types";
import type { Landing } from "./use-landing";
import type { Moves } from "./use-moves";
import type { Page } from "./use-page";

interface KeyContext {
  page: Page;
  items: readonly Item[];
  stops: Stops | null;
  /** The stop Tab reaches. */
  active: Aim | null;
  setAim: (aim: Aim | null) => void;
  rules: Rules;
  moves: Moves;
  landing: Landing;
  onMove: EventCalendarProps["onMove"];
  onOpen: EventCalendarProps["onOpen"];
  onCreate: EventCalendarProps["onCreate"];
  create: (span: Span, allDay: boolean) => void;
  openDay: (day: number) => void;
  /** Minutes since midnight when the day is opened at. */
  morning: number;
}

const ARROWS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

export function useKeys(context: KeyContext, body: RefObject<HTMLDivElement | null>) {
  const { page, items, stops, active, setAim, rules, moves, landing } = context;
  const { onMove, onOpen, onCreate, create, openDay, morning } = context;
  const { last, moving, keeping } = landing;

  const goTo = (aim: Aim): void =>
    keeping(() => {
      setAim(aim);
      if (!page.rows?.flat().includes(aim.day)) page.setDate(aim.day);
    });

  const { lifted, setLifted } = moves;
  const liftedItem = lifted && items.find((item) => item.id === lifted.id);
  if (lifted && !liftedItem) {
    // The app took it away while it was held.
    setLifted(null);
    moves.draft(lifted.id, null);
  }

  const drop = (item: Item, home: Span): void => {
    const to = { start: item.start, end: item.end };
    setLifted(null);
    const still = same(to, home);
    if (still) moves.draft(item.id, null);
    const kept = still || moves.settle(item, to);
    moves.tell(kept ? "dropped" : "refused", item, kept ? to : home);
  };

  const carryBy = (item: Item, key: string, longer: boolean, rtl: boolean): void => {
    const sideways = key === "ArrowLeft" || key === "ArrowRight";
    const way = key === "ArrowDown" || key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : -1;
    const overDays = page.view === "month" || item.bar;
    let to: Span = { start: item.start, end: item.end };
    if (longer) {
      if (sideways && overDays && item.bar) to = { start: item.start, end: item.end + way * 1440 };
      else if (!sideways && !overDays) to = lengthened(item, way, rules);
      if (to.end - to.start < (item.bar ? 1440 : 1)) return;
    } else if (sideways) {
      const day = dayOf(item.start);
      to = byDays(item, shownDay(day + way, way, page.week) - day);
    } else if (page.view === "month") to = byDays(item, way * 7);
    else if (!item.bar) to = stepped(item, way, rules);
    if (same(to, item)) return;
    // The page stays while any of it is in sight, and otherwise turns to the end that's nearer.
    const days = page.rows?.flat() ?? [];
    const seen = seenOn(to, days);
    const day = seen ?? dayOf(to.start < days[0] * DAY ? Math.max(to.start, to.end - 1) : to.start);
    keeping(() => {
      moves.draft(item.id, to);
      setAim({ day, key: `e:${item.id}`, at: minuteOf(to.start) });
      if (seen === undefined) page.setDate(day);
    });
    moves.tell("moved", item, to);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || !body.current || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const stop = (event.target as HTMLElement).dataset.stop ?? "";
    for (const el of [body.current, event.target as HTMLElement]) el.removeAttribute("data-anwyn-pointed");
    const id = stop.startsWith("e:") ? stop.slice(2) : null;
    const item = items.find((one) => one.id === id);
    const known = Number(stop.slice(2));

    if (lifted && liftedItem && item === liftedItem) {
      if (ARROWS.has(key)) carryBy(item, key, event.shiftKey, isRtl(body.current));
      else if (key === " " || key === "Enter") keeping(() => drop(item, lifted.home), false);
      else if (key === "Escape") {
        event.stopPropagation();
        keeping(() => {
          setLifted(null);
          moves.draft(item.id, null);
          setAim(lifted.aim);
          if (lifted.date !== null) page.setDate(lifted.date);
        });
        moves.tell("returned", item, lifted.home);
      } else return;
      event.preventDefault();
      return;
    }
    if (key === " " || key === "Enter") {
      if (stop === "" || (key === " " && event.repeat)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (item) {
        if (key === "Enter" || !onMove) onOpen?.(item.event);
        else if (item.event.locked) moves.say(page.say.locked(item.event.title));
        else {
          setLifted({ id: item.id, home: { start: item.start, end: item.end }, date: page.date, aim: active });
          moves.tell("lifted", item, item);
        }
      } else if (stop.startsWith("s:")) create(hourFrom(known, rules.hours), false);
      else if (stop.startsWith("m:") || !onCreate) openDay(known);
      else create(drawnDays(known, known), true);
      return;
    }
    if (key === "PageUp" || key === "PageDown") {
      if (page.date === null) return;
      event.preventDefault();
      const to = turned(page.view, page.date, key === "PageDown" ? 1 : -1, page.week);
      const by = active && page.view === "week" ? to - page.date : 0;
      keeping(() => {
        setAim(active && { day: by === 0 ? to : active.day + by, at: active.at });
        page.setDate(to);
      });
      return;
    }
    if (!stops || !active) return;
    const aim = moveStop(stops, active, key, isRtl(body.current), morning);
    if (aim === null) {
      // Nothing further that way: the arrows still shouldn't scroll what they're moving about in.
      if (ARROWS.has(key)) event.preventDefault();
      return;
    }
    event.preventDefault();
    const way = aim.day < active.day ? -1 : 1;
    goTo(aim.key === undefined && page.view !== "month" ? { ...aim, day: shownDay(aim.day, way, page.week) } : aim);
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>): void => {
    const el = event.target as HTMLElement;
    last.current = el;
    if (moving.current || el.dataset.stop === undefined || el.dataset.stop === active?.key) return;
    setAim({ day: Number(el.dataset.day), key: el.dataset.stop, at: Number(el.dataset.at) });
  };

  // Left while it's lifted, it's put down where it is.
  const onBlur = (): void => {
    last.current = null;
    if (!moving.current && lifted && liftedItem) drop(liftedItem, lifted.home);
  };

  return { onKeyDown, onFocus, onBlur };
}
