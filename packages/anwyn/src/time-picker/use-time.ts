// The time, what has been typed, and what is wrong with either.
import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { Clock } from "./clock";
import { minutesOf, parseTime, timeOf, within } from "./time";
import type { TimeLabels, TimePickerProps } from "./types";
import { useFormValue } from "../internal/form-value";

export function useTime(
  props: TimePickerProps,
  clock: Clock,
  labels: TimeLabels,
  field: RefObject<HTMLInputElement | null>,
) {
  const { value, defaultValue = "", onValueChange, required = false } = props;
  const [own, setOwn] = useState(defaultValue);
  /** What has been typed and not yet read, or couldn't be. Forgotten when the time changes under it. */
  const [draft, setDraft] = useState<{ text: string; wrong: string } | null>(null);
  /** Shown once the field has been left, or the form sent. */
  const [problem, setProblem] = useState("");

  const given = minutesOf(value ?? own);
  const chosen = given === null ? "" : timeOf(given);
  const min = minutesOf(props.min);
  const max = minutesOf(props.max);
  const fits = (minutes: number): boolean => within(minutes, min, max);
  const outside = (): string =>
    labels.outside(min === null ? null : clock.write(min), max === null ? null : clock.write(max));

  const [seen, setSeen] = useState(chosen);
  if (seen !== chosen) {
    setSeen(chosen);
    setDraft(null);
    setProblem("");
  }

  const put = (next: string): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const { ask, held } = useFormValue([chosen], ([next]) => {
    const minutes = minutesOf(next);
    if (!next || (minutes !== null && fits(minutes))) put(next);
  });
  const change = (next: string): void => {
    setDraft(null);
    setProblem("");
    if (next === chosen) return;
    ask([next]);
    put(next);
  };

  const written = given === null ? "" : clock.write(given);
  /** What typed words come to, and what is wrong with them. */
  const judge = (typed: string): { next: string; wrong: string } => {
    if (typed === written) return { next: chosen, wrong: "" };
    if (!typed.trim()) return { next: "", wrong: "" };
    const minutes = parseTime(typed, clock.marks, fits);
    if (minutes === null) return { next: chosen, wrong: labels.invalid };
    return fits(minutes) ? { next: timeOf(minutes), wrong: "" } : { next: chosen, wrong: outside() };
  };
  const text = draft ? draft.text : written;
  const commit = (): void => {
    if (!draft) return;
    const { next, wrong } = judge(draft.text);
    if (!wrong) {
      change(next);
      return;
    }
    setDraft({ ...draft, wrong });
    setProblem(wrong);
  };

  // A time the app gave is held to the same rules, as a native field holds it.
  const faultOf = (typed: string, held: boolean): string => {
    if (required && !typed.trim()) return labels.missing;
    if (held || typed === written) return given !== null && !fits(given) ? outside() : "";
    return judge(typed).wrong;
  };
  const fault = faultOf(text, !draft);

  const root = useRef({ defaultValue, commit });
  useEffect(() => {
    root.current = { defaultValue, commit };
  });
  useEffect(() => {
    const form = field.current?.closest("form");
    const reset = (event: Event): void => {
      // Heard before React's own handlers, which may still call it off.
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        setOwn(root.current.defaultValue);
        setDraft(null);
        setProblem("");
      });
    };
    // Sent by the app while the field is still being typed in. Heard before React's handlers read the form.
    const submit = (event: Event): void => {
      if (event.target === form) flushSync(() => root.current.commit());
    };
    form?.addEventListener("reset", reset);
    form?.addEventListener("submit", submit);
    return () => {
      form?.removeEventListener("reset", reset);
      form?.removeEventListener("submit", submit);
    };
  }, [field]);

  return {
    chosen,
    minutes: given,
    min,
    max,
    text,
    fault,
    problem,
    held,
    change,
    commit,
    setProblem,
    /** Takes what is being typed, and says what a form should be told is wrong with it. */
    type: (next: string): string => {
      setDraft({ text: next, wrong: "" });
      return faultOf(next, false);
    },
  };
}
