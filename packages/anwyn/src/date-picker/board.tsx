import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Chooser, type Choice } from "./chooser";
import {
  addMonths,
  addToMonth,
  clampDay,
  isDay,
  monthGrid,
  monthOf,
  partsOf,
  type Day,
  type Month,
} from "../internal/days";
import { moveDay } from "../internal/day-keys";
import { MonthPane } from "./month";
import { pressRing } from "./press-ring";
import type { DateRange, End, Rules } from "./range";
import type { CalendarProps } from "./types";
import { usePress } from "./use-press";
import type { Tongue } from "./use-context";

export interface BoardProps {
  /** Extra props for the root element. */
  root: Omit<CalendarProps, "value" | "defaultValue" | "onValueChange">;
  tongue: Tongue;
  rules: Rules;
  chosen: DateRange;
  isRange: boolean;
  /** Which day of a range is asked for. */
  asked?: End;
  /** Six weeks tall whatever the month, for a calendar that opens beside its field. */
  steady?: boolean;
  /** Said over a range: which day to choose, and what limits it. */
  ask?: { text: string; hint: string };
  /** Empties the range. */
  onClear?: () => void;
  today: Day;
  defaultMonth: Month | undefined;
  noteOf: ((day: Day) => ReactNode) | undefined;
  onPick: (day: Day) => void;
}

/** The root's own attributes, without the props that are ours. */
function split(root: BoardProps["root"]) {
  const attributes: Partial<BoardProps["root"]> = { ...root };
  for (const name of OURS) Reflect.deleteProperty(attributes, name);
  const { className, theme = "auto" } = root;
  return { className, theme, attributes };
}

const OURS = [
  "className",
  "theme",
  "ref",
  "min",
  "max",
  "isUnavailable",
  "locale",
  "weekStart",
  "noteOf",
  "labels",
  "defaultMonth",
  "onKeyDown",
] as const;

const Arrow = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} />
  </svg>
);

const realMonth = (month: string | undefined): Month => (month && isDay(`${month}-01`) ? month : "");

/** The calendar itself: a heading, the weekdays and the month, sliding the way you go. */
export function Board(props: BoardProps): ReactElement {
  const { root, tongue, rules, chosen, isRange, asked = "from", ask, steady = false } = props;
  const { today, defaultMonth, noteOf, onPick, onClear } = props;
  const { words, weekStart, labels } = tongue;
  const { min, max } = rules;
  const id = useDomId("anwyn-date");
  const box = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(box, root.ref);
  const view = useRef<HTMLDivElement>(null);
  const wantsFocus = useRef<"day" | "chooser" | "title" | null>(null);

  // Where the chosen day is, else today: what it opens on, and what it returns to when the value is changed outside.
  const home = chosen.from || chosen.to;
  const firstMonth = monthOf(home) || realMonth(defaultMonth) || monthOf(today && clampDay(today, min, max));
  const [moved, setMoved] = useState<Month>("");
  const month = moved || firstMonth;
  const [focused, setFocused] = useState<Day>("");
  const [pointed, setPointed] = useState<Day>("");
  const [mode, setMode] = useState<"days" | "months" | "years">("days");
  const [year, setYear] = useState(0);
  const [cell, setCell] = useState(0);
  const [said, setSaid] = useState("");

  const key = `${chosen.from} ${chosen.to}`;
  const [seen, setSeen] = useState({ key, month });
  if (seen.key !== key) {
    const shown = seen.month;
    const stays = shown !== "" && [chosen.from, chosen.to].some((day) => monthOf(day) === shown);
    setSeen({ key, month });
    setMoved(stays || !home ? shown : monthOf(home));
  } else if (seen.month !== month) {
    setSeen({ key, month });
  }

  const roving = [focused, chosen.from, chosen.to, today].find((day) => day && monthOf(day) === month);
  const rovingDay = roving ?? (month ? clampDay(`${month}-01`, min, max) : "");

  const within = (to: Month): boolean => !(min && to < monthOf(min)) && !(max && to > monthOf(max));
  const show = (to: Month): void => {
    setMoved(to);
    setSaid(words.title(to));
  };
  const go = (by: -1 | 1): boolean => {
    const to = month ? addToMonth(month, by) : "";
    if (!to || to === month || !within(to)) return false;
    if (focused) setFocused(clampDay(addMonths(focused, by), min, max));
    show(to);
    return true;
  };
  const press = (day: Day): void => {
    setFocused(day);
    onPick(day);
  };
  const presses = usePress(view, { go, choose: press, isRange, isHalf: asked === "to" });

  useIsoLayoutEffect(() => {
    const want = wantsFocus.current;
    if (!want) return;
    wantsFocus.current = null;
    const selector = {
      day: "[data-anwyn-roving]",
      chooser: '.anwyn-date-chooser > [tabindex="0"]',
      title: ".anwyn-date-title",
    }[want];
    box.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  });

  const open = (next: "months" | "years", at: number): void => {
    wantsFocus.current = "chooser";
    setCell(at);
    setMode(next);
  };
  const toTitle = (): void => {
    if (mode === "days") {
      setYear(partsOf(`${month}-01`).year);
      open("months", partsOf(`${month}-01`).month - 1);
    } else if (mode === "months") {
      open("years", ((year % 12) + 12) % 12);
    } else {
      wantsFocus.current = "title";
      setMode("days");
    }
  };

  const decade = year - (((year % 12) + 12) % 12);
  const choices: Choice[] = Array.from({ length: 12 }, (_, i) => {
    if (mode === "years") {
      const y = decade + i;
      const off =
        y < 1 ||
        y > 9999 ||
        (min !== undefined && y < partsOf(min).year) ||
        (max !== undefined && y > partsOf(max).year);
      return { id: y, text: String(y), chosen: month !== "" && y === partsOf(`${month}-01`).year, off };
    }
    const value = `${String(year).padStart(4, "0")}-${String(i + 1).padStart(2, "0")}`;
    return { id: i + 1, text: words.months[i], chosen: value === month, off: !within(value) };
  });
  const choose = (picked: number): void => {
    if (mode === "years") {
      setYear(picked);
      open("months", partsOf(`${month}-01`).month - 1);
      return;
    }
    const to = `${String(year).padStart(4, "0")}-${String(picked).padStart(2, "0")}`;
    wantsFocus.current = "day";
    // The same date of the new month.
    const by = (year - partsOf(rovingDay).year) * 12 + picked - partsOf(rovingDay).month;
    setFocused(clampDay(addMonths(rovingDay, by), min, max));
    show(to);
    setMode("days");
  };
  const page = (by: number): void => {
    if (mode === "days") go(by < 0 ? -1 : 1);
    else setYear((now) => Math.min(9999, Math.max(1, now + by * (mode === "months" ? 1 : 12))));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape" && mode !== "days") {
      // Only the months close: a popover around them stays.
      event.stopPropagation();
      event.preventDefault();
      wantsFocus.current = "title";
      setMode("days");
      return;
    }
    const day = (event.target as HTMLElement).dataset.anwynDay;
    if (!day) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = moveDay(event.key, day, { shift: event.shiftKey, weekStart, rtl, min, max });
    if (to === null) return;
    event.preventDefault();
    wantsFocus.current = "day";
    setFocused(to);
    setPointed(to);
    if (monthOf(to) !== month) show(monthOf(to));
  };

  const offAt = (by: -1 | 1): boolean => mode === "days" && (!month || !within(addToMonth(month, by)));
  const title = !month
    ? ""
    : mode === "days"
      ? words.title(month)
      : mode === "months"
        ? String(year)
        : `${decade} – ${decade + 11}`;
  const names = mode === "days" ? [labels.previous, labels.next] : [labels.earlier, labels.later];
  const weeks = month && !steady ? monthGrid(month, weekStart).length : steady ? 6 : 5;

  const { className, theme, attributes } = split(root);

  return (
    <div
      {...attributes}
      {...pressRing}
      ref={merged}
      className={className}
      data-anwyn-theme={theme}
      data-anwyn-noted={noteOf ? "" : undefined}
      data-anwyn-mode={mode}
      onKeyDown={(event) => {
        root.onKeyDown?.(event);
        if (!event.defaultPrevented) onKeyDown(event);
      }}
    >
      {ask ? (
        <div className="anwyn-date-ask">
          <p aria-live="polite">
            {ask.text}
            {ask.hint ? <span>{ask.hint}</span> : null}
          </p>
          <button
            type="button"
            className="anwyn-date-clear"
            aria-disabled={home ? undefined : true}
            onClick={() => {
              if (!home) return;
              wantsFocus.current = "day";
              onClear?.();
            }}
          >
            {labels.clear}
          </button>
        </div>
      ) : null}
      <div className="anwyn-date-head">
        <button
          type="button"
          className="anwyn-date-title"
          aria-label={title ? `${title}, ${labels.months}` : labels.months}
          onClick={month ? toTitle : undefined}
        >
          {title}
          <Arrow d="m4 6 4 4 4-4" />
        </button>
        <button
          type="button"
          className="anwyn-date-step"
          aria-label={names[0]}
          aria-disabled={offAt(-1) || undefined}
          onClick={() => page(-1)}
        >
          <Arrow d="M10 3.5 5.5 8l4.5 4.5" />
        </button>
        <button
          type="button"
          className="anwyn-date-step"
          aria-label={names[1]}
          aria-disabled={offAt(1) || undefined}
          onClick={() => page(1)}
        >
          <Arrow d="M6 3.5 10.5 8 6 12.5" />
        </button>
      </div>
      <div className="anwyn-date-body">
        <div className="anwyn-date-days" inert={mode !== "days"}>
          <div className="anwyn-date-weekdays" aria-hidden="true">
            {Array.from({ length: 7 }, (_u, i) => (
              <span key={i}>{words.weekdays[(weekStart + i) % 7].short.replace(".", "").slice(0, 3)}</span>
            ))}
          </div>
          <div
            {...presses}
            ref={view}
            className="anwyn-date-view"
            style={{ "--anwyn-date-weeks": weeks } as CSSProperties}
            onPointerLeave={() => setPointed("")}
          >
            {month
              ? ([-1, 0, 1] as const).map((side) => {
                  const shown = addToMonth(month, side);
                  if (side !== 0 && (shown === month || !within(shown))) return null;
                  return (
                    <MonthPane
                      key={shown}
                      id={`${id}-${shown}`}
                      month={shown}
                      side={side}
                      tongue={tongue}
                      rules={rules}
                      chosen={chosen}
                      isRange={isRange}
                      asked={asked}
                      pointed={pointed}
                      today={today}
                      roving={rovingDay}
                      noteOf={noteOf}
                      onPoint={setPointed}
                      onPress={press}
                    />
                  );
                })
              : null}
          </div>
        </div>
        {mode === "days" ? null : (
          <Chooser label={title} choices={choices} roving={cell} onRove={setCell} onChoose={choose} onPast={page} />
        )}
      </div>
      <div aria-live="polite" style={srOnly}>
        {said}
      </div>
    </div>
  );
}
