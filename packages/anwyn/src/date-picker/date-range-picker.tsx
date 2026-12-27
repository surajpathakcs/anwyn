import { useRef, useState, type ReactElement } from "react";
import { useDomId } from "../internal/dom-id";
import { FormValue, useFormValue } from "../internal/form-value";
import { clamp } from "../internal/math";
import { useIsoLayoutEffect } from "../internal/ref";
import { Board } from "./board";
import { isDay } from "../internal/days";
import { Field } from "./field";
import { Frame } from "./frame";
import { parseDay } from "./parse";
import {
  askedOf,
  canOpen,
  canSpan,
  inBounds,
  NONE,
  pick,
  refusalOf,
  type DateRange,
  type End,
  type Rules,
} from "./range";
import type { DateRangePickerProps } from "./types";
import { localToday, useToday } from "../internal/day-context";
import { useTongue, wordsFor } from "./use-context";
import { usePopover, useReset } from "./use-picker";

const ENDS = ["from", "to"] as const satisfies End[];

/** The range after one end is typed, or null if that day can't be it. */
function typed(range: DateRange, end: End, day: string, rules: Rules): DateRange | null {
  const other = end === "from" ? range.to : range.from;
  if (end === "from") {
    if (!canOpen(day, rules)) return null;
    return { from: day, to: other && canSpan(day, other, rules) ? other : "" };
  }
  if (!other) return inBounds(day, rules) ? { from: "", to: day } : null;
  if (canSpan(other, day, rules)) return { from: other, to: day };
  // An earlier day turns it round.
  return day < other && canSpan(day, other, rules) ? { from: day, to: other } : null;
}

/** A first and a last day, typed or picked. One band joins them. */
export function DateRangePicker({
  value,
  defaultValue = NONE,
  onValueChange,
  minNights = 1,
  maxNights = Infinity,
  ...props
}: DateRangePickerProps): ReactElement {
  const id = useDomId("anwyn-date");
  const tongue = useTongue(props.locale, props.weekStart, props.labels);
  const today = useToday();
  const { anchor, opener, ...pop } = usePopover();
  const [own, setOwn] = useState(defaultValue);
  const [problems, setProblems] = useState({ from: "", to: "" });
  /** Why the day last pressed can't be had. */
  const [refusal, setRefusal] = useState("");
  const given = value ?? own;
  const from = isDay(given.from) ? given.from : "";
  const to = isDay(given.to) ? given.to : "";
  const range: DateRange = { from, to };
  const asked = pop.phase === "chosen" ? "to" : askedOf(range); // still the last while it's being shown
  const { min, max, isUnavailable, name, required = false, disabled = false } = props;
  const fewest = Math.max(0, Math.floor(minNights) || 0);
  const rules: Rules = {
    min,
    max,
    isUnavailable,
    minNights: fewest,
    maxNights: clamp(maxNights || Infinity, fewest, Infinity),
  };
  const message = [props.error, problems.from, problems.to].find(Boolean) ?? "";

  // Kept apart from state: a Form puts both ends back before React renders again.
  const now = useRef(range);
  useIsoLayoutEffect(() => {
    now.current = range;
  });
  const put = (next: DateRange): void => {
    now.current = next;
    setOwn(next);
    onValueChange?.(next);
  };
  const take = (end: End, day: string): void => {
    if (day && !(isDay(day) && inBounds(day, rules))) return;
    const next = { ...now.current, [end]: day };
    if (next.from && next.to && !canSpan(next.from, next.to, rules)) return;
    put(next);
  };
  const values = {
    from: useFormValue([from], ([day]) => take("from", day)),
    to: useFormValue([to], ([day]) => take("to", day)),
  };
  const change = (next: DateRange): void => {
    setRefusal("");
    if (next.from === from && next.to === to) return;
    for (const end of ENDS) values[end].ask([next[end]]);
    put(next);
  };
  const type = (end: End, text: string): string => {
    if (!text.trim()) {
      change({ ...range, [end]: "" });
      return "";
    }
    const day = parseDay(
      text,
      tongue.locale,
      { today: localToday(), min: end === "to" && from ? from : min, max },
      tongue.words,
    );
    if (!day) return tongue.labels.invalid;
    const next = typed(range, end, day, rules);
    if (!next) return tongue.labels.refused;
    change(next);
    return "";
  };
  useReset(anchor, () => {
    setOwn(defaultValue);
    setProblems({ from: "", to: "" });
  });

  return (
    <Frame
      id={id}
      root={props}
      labels={tongue.labels}
      anchor={anchor}
      opener={opener}
      pop={pop}
      message={message}
      title={props.label}
      fields={ENDS.map((end) => (
        <span key={end} style={{ display: "contents" }}>
          <Field
            id={`${id}-${end}`}
            name={name && `${name}.${end}`}
            label={tongue.labels[end]}
            text={range[end] && tongue.words.field(range[end])}
            value={range[end]}
            required={required}
            disabled={disabled}
            invalid={[props.error, problems[end]].some(Boolean)}
            describedBy={message ? `${id}-error` : undefined}
            onType={(text) => type(end, text)}
            onProblem={(problem) => setProblems((now) => (now[end] === problem ? now : { ...now, [end]: problem }))}
            onOpen={(typing) => {
              setRefusal("");
              pop.open(typing);
            }}
            onShut={pop.shut}
            asked={pop.isOpen && asked === end}
            missing={end === "from" ? tongue.labels.askFrom : tongue.labels.askTo}
          />
          {name === undefined ? null : <FormValue {...values[end].held} name={`${name}.${end}`} disabled={disabled} />}
        </span>
      ))}
      calendar={
        <Board
          root={{ className: "anwyn-date-calendar" }}
          tongue={tongue}
          rules={rules}
          chosen={range}
          isRange
          steady
          ask={{
            text: asked === "from" ? tongue.labels.askFrom : tongue.labels.askTo,
            hint:
              rules.minNights > 1 || rules.maxNights < Infinity
                ? tongue.labels.nights(rules.minNights, rules.maxNights)
                : "",
            refusal,
          }}
          onClear={() => change(NONE)}
          today={today}
          defaultMonth={props.defaultMonth}
          noteOf={props.noteOf}
          onPick={(day) => {
            // While the finished range is shown, its last day again (a double click) leaves it be.
            if (pop.phase === "chosen" && day === to) return;
            const next = pick(range, day, rules);
            if (!next) {
              const why = refusalOf(range, day, rules);
              setRefusal(why ? wordsFor(why, tongue, rules) : "");
              return;
            }
            change(next);
            if (next.to) pop.done();
            else if (pop.phase === "chosen") pop.open(); // another has been started, so stay
          }}
        />
      }
    />
  );
}
