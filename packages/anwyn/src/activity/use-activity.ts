// The days as the grid shows them, and the one day the Tab key reaches.
import { useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useDayWords } from "../internal/day-context";
import { moveDay } from "../internal/day-keys";
import type { Day } from "../internal/days";
import { LABELS } from "./labels";
import { summarise } from "./runs";
import type { ActivityDay, ActivityProps } from "./types";
import { countsOf, monthNames, monthStarts, rangeOf, shadeOf, stepsOf, weeksOf } from "./year";

export interface Cell extends ActivityDay {
  shade: number;
  words: string;
}

type Given = Pick<
  ActivityProps,
  "days" | "from" | "to" | "describe" | "steps" | "weekStart" | "locale" | "labels" | "onSelect"
>;

export function useActivity({ days, from, to, describe, steps, weekStart, locale, labels: given, onSelect }: Given) {
  const labels = { ...LABELS, ...given };
  const tongue = useDayWords(locale, weekStart);
  const counts = useMemo(() => countsOf(days), [days]);
  const range = rangeOf(counts, from, to);
  const weeks = range ? weeksOf(range, tongue.weekStart) : [];
  const starts = monthStarts(weeks);

  const inside = weeks.flat().filter(Boolean);
  const bounds = steps ?? stepsOf(inside.map((day) => counts.get(day) ?? 0));
  const say = (day: ActivityDay): string =>
    describe ? describe(day) : labels.day(day.count, tongue.words.full(day.date));
  const cells = new Map<Day, Cell>(
    inside.map((date) => {
      const count = counts.get(date) ?? 0;
      return [date, { date, count, shade: shadeOf(count, bounds), words: say({ date, count }) }];
    }),
  );

  const sum = range ? summarise(counts, range) : null;
  const said = sum?.best
    ? [labels.total(sum.total), labels.run(sum.run), labels.best(say(sum.best))]
    : range
      ? [labels.none]
      : [];

  const [kept, setRoving] = useState<Day>("");
  const roving = cells.has(kept) ? kept : (range?.to ?? "");

  const dayOf = (target: EventTarget): Cell | undefined =>
    cells.get(
      (target instanceof Element ? target.closest<HTMLElement>("[data-anwyn-day]") : null)?.dataset.anwynDay ?? "",
    );

  // Weeks run across and days down, so the arrows trade places before `moveDay` reads them.
  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>): void => {
    const day = dayOf(event.target);
    if (!day || !range || event.altKey || event.ctrlKey || event.metaKey) return;
    const table = event.currentTarget;
    const rtl = getComputedStyle(table).direction === "rtl";
    const turned: Partial<Record<string, string>> = {
      ArrowUp: "ArrowLeft",
      ArrowDown: "ArrowRight",
      ArrowLeft: rtl ? "ArrowDown" : "ArrowUp",
      ArrowRight: rtl ? "ArrowUp" : "ArrowDown",
    };
    const next = moveDay(turned[event.key] ?? event.key, day.date, {
      shift: event.shiftKey,
      weekStart: tongue.weekStart,
      rtl: false,
      min: range.from,
      max: range.to,
    });
    if (!next) return;
    event.preventDefault();
    setRoving(next);
    table.querySelector<HTMLElement>(`[data-anwyn-day="${next}"]`)?.focus();
  };

  const onClick = (event: MouseEvent<HTMLTableElement>): void => {
    const day = dayOf(event.target);
    if (!day) return;
    setRoving(day.date);
    onSelect?.({ date: day.date, count: day.count });
  };

  return {
    labels,
    tongue,
    weeks,
    cells,
    starts,
    named: monthNames(starts, weeks.length),
    range: range ? `${range.from} ${range.to} ${tongue.weekStart}` : "",
    said,
    roving,
    onKeyDown,
    onClick,
    onFocus: (event: { target: EventTarget }) => {
      const day = dayOf(event.target);
      if (day) setRoving(day.date);
    },
  };
}
