// The time, what has been typed, and what is wrong with either.
import { useEffect, useRef, useState, type RefObject } from "react";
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
  const text = draft ? draft.text : written;
  const commit = (): void => {
    if (!draft) return;
    if (draft.text === written || !draft.text.trim()) {
      change(draft.text === written ? chosen : "");
      return;
    }
    const minutes = parseTime(draft.text, clock.marks, fits);
    const wrong = minutes === null ? labels.invalid : fits(minutes) ? "" : outside();
    if (minutes !== null && !wrong) {
      change(timeOf(minutes));
      return;
    }
    setDraft({ ...draft, wrong });
    setProblem(wrong);
  };

  // A time the app gave is held to the same rules, as a native field holds it.
  let fault = draft?.wrong ?? "";
  if (!fault && required && !text.trim()) fault = labels.missing;
  else if (!fault && !draft && given !== null && !fits(given)) fault = outside();

  const root = useRef({ defaultValue });
  useEffect(() => {
    root.current = { defaultValue };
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
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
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
    type: (next: string): void => {
      setDraft({ text: next, wrong: "" });
    },
  };
}
