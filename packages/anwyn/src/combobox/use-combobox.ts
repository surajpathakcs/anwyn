// What's typed, chosen, open and said, and the verbs that change it.
import { useEffect, useRef, useState } from "react";
import { useDomId } from "../internal/dom-id";
import { useFormValue } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { rowsOf, step } from "./rows";
import type { ComboboxOption, ComboboxSharedProps } from "./types";
import { useTravel } from "./use-travel";
import { WORDS } from "./words";

/** How long typing has to stop before the number of results is said, in milliseconds. */
const PAUSE = 400;

export interface BaseProps extends ComboboxSharedProps {
  multiple: boolean;
  values: readonly string[];
  max?: number;
  onValues: (values: string[]) => void;
  onReset: () => void;
}

type Behaviour = Pick<
  BaseProps,
  | "multiple"
  | "values"
  | "max"
  | "onValues"
  | "onReset"
  | "options"
  | "onSearch"
  | "onCreate"
  | "loading"
  | "required"
  | "disabled"
  | "labels"
>;

export function useCombobox({
  multiple,
  values,
  max,
  onValues,
  onReset,
  options,
  onSearch,
  onCreate,
  loading = false,
  required = false,
  disabled = false,
  labels,
}: Behaviour) {
  const words = { ...WORDS, ...labels };

  const id = useDomId("anwyn-combobox");
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  /** What has been typed. Null: nothing since the last choice. */
  const [draft, setDraft] = useState<string | null>(null);
  const [phase, setPhase] = useState<"closed" | "open" | "leaving">("closed");
  const [pointed, setPointed] = useState<string | null>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  // What was chosen may be gone from the options of your next search.
  const [kept, setKept] = useState<ReadonlyMap<string, ComboboxOption>>(new Map());

  const known = (value: string): ComboboxOption =>
    options.find((option) => option.value === value) ?? kept.get(value) ?? { value, label: value };
  const chosen = values.map(known);
  const isOpen = phase === "open" && !disabled;
  const query = draft ?? "";
  const text = draft ?? (multiple ? "" : (chosen.at(0)?.label ?? ""));
  const full = multiple && max !== undefined && values.length >= max;

  const rows = rowsOf({
    options,
    values,
    query,
    searched: !!onSearch,
    full,
    add: onCreate && words.add,
  });
  const fresh = query.trim();
  const at = rows.findIndex((row) => row.option.value === pointed && !row.disabled);
  const active = at >= 0 ? at : fresh ? step(rows, -1, 1) : -1;

  const missing = required && !disabled && values.length === 0;
  useIsoLayoutEffect(() => {
    input.current?.setCustomValidity(missing ? words.required : "");
  }, [missing, words.required]);
  const { ask, held } = useFormValue(values, (found) => {
    setDraft(null);
    onValues(multiple ? found.slice(0, max) : found.slice(0, 1));
  });
  const change = (next: string[]): void => {
    ask(next);
    onValues(next);
  };

  const travel = useTravel(root, box, values.join("\n"));

  const write = (next: string | null): void => {
    if ((next ?? "") !== query) onSearch?.(next ?? "");
    setDraft(next);
  };
  const open = (): void => {
    if (disabled || isOpen) return;
    setPointed(multiple ? null : (values.at(0) ?? null));
    setPhase("open");
  };
  const close = (): void => setPhase((now) => (now === "open" ? "leaving" : now));
  const back = (): void => input.current?.focus();

  const remove = (value: string): void => {
    travel.drop(value);
    travel.note();
    setMarked(null);
    setSaid(words.removed(known(value).label));
    change(values.filter((one) => one !== value));
  };
  const choose = (index: number): void => {
    const row = rows.at(index);
    if (!isOpen || index < 0 || !row || row.disabled) return;
    const { option } = row;
    setMarked(null);
    if (row.create) {
      onCreate?.(fresh);
      write(null);
      if (!multiple) close();
      return;
    }
    setPointed(option.value);
    if (multiple && row.chosen) {
      remove(option.value);
      return;
    }
    if (!row.chosen) {
      const from = document.getElementById(`${id}-${index}`)?.querySelector(".anwyn-combobox-words");
      if (from) travel.note({ value: option.value, label: option.label, row: from });
      setKept((now) => new Map(now).set(option.value, option));
      setSaid(words.added(option.label));
      change(multiple ? [...values, option.value] : [option.value]);
    }
    write(null);
    if (!multiple) close();
  };

  /** Takes the choice out, and whatever was typed. */
  const clear = (): void => {
    if (values.length > 0) {
      setSaid(words.removed(chosen[0].label));
      change([]);
    }
    write(null);
  };
  /** The focus has left the whole thing. */
  const settle = (): void => {
    close();
    setMarked(null);
    if (!multiple && draft === "") clear();
    else write(null);
  };
  const type = (next: string): void => {
    write(next);
    setPointed(null);
    setMarked(null);
    setPhase("open");
  };

  const count = rows.filter((row) => !row.create).length;
  const results = count === 0 ? words.empty : words.results(count);
  useEffect(() => {
    if (!isOpen || !fresh || loading) return;
    const timer = setTimeout(() => setSaid(results), PAUSE);
    return () => clearTimeout(timer);
  }, [isOpen, fresh, loading, results]);

  const reset = useLatest(() => {
    setDraft(null);
    setMarked(null);
    setPhase("closed");
    onReset();
  });
  useEffect(() => {
    const owner = input.current?.form;
    const listener = (): void => reset.current();
    owner?.addEventListener("reset", listener);
    return () => owner?.removeEventListener("reset", listener);
  }, [reset]);

  return {
    id,
    root,
    box,
    input,
    words,
    chosen,
    rows,
    active,
    query,
    text,
    phase,
    isOpen,
    marked,
    said,
    held,
    mark: setMarked,
    point: setPointed,
    /** Says something to screen readers. */
    say: setSaid,
    gone: (): void => setPhase("closed"),
    type,
    write,
    open,
    close,
    back,
    choose,
    remove,
    clear,
    settle,
  };
}

export type Combo = ReturnType<typeof useCombobox>;
