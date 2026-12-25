// The list that's open: which step it's at, its rows, and what choosing one does.
import { useState } from "react";
import { find } from "../internal/find";
import { ends, reopen, reworded, start, textOf, toggled, withField, type Draft, type Part } from "./draft";
import { readNumber } from "./number";
import { offersFor } from "./offers";
import { write, writeOne, type Tongue } from "./sentence";
import type { Filter, FilterField, FilterOption, FilterValue, FilterVerb } from "./types";
import type { Store } from "./use-filters";
import { useOptions } from "./use-options";
import { keyOf, listOf, verbsOf } from "./verbs";

export interface Row {
  id: string;
  label: string;
  field?: FilterField;
  count?: number;
  /** Undefined where nothing can be chosen, only gone on with. */
  isChosen?: boolean;
  /** More steps follow. */
  goesOn?: boolean;
  act: () => void;
}

interface Options {
  fields: readonly FilterField[];
  store: Store;
  tongue: Tongue;
  learn: (field: string, options: readonly FilterOption[]) => void;
}

const contentOf = (filter: Filter): string => keyOf([{ ...filter, id: "" }]);

export function useBuilder({ fields, store, tongue, learn }: Options) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isAsked, setAsked] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);
  /** What was last put in for the draft, to know it by if the app gives it another id. */
  const [put, setPut] = useState<string | null>(null);

  const { filters, base } = store;
  const { labels } = tongue;
  const field = fields.find(({ id }) => id === draft?.field);
  const isOpen = isAsked && draft !== null && (draft.field === null || field !== undefined);

  const mineIn = (all: readonly Filter[]): Filter | undefined =>
    draft?.id
      ? (all.find(({ id }) => id === draft.id) ??
        (put === null ? undefined : all.find((one) => contentOf(one) === put)))
      : undefined;
  const mine = mineIn(filters);

  const go = (next: Draft): void => {
    setDraft(next);
    setPointed(null);
  };
  const open = (next: Draft): void => {
    go(next);
    setPut(null);
    setAsked(true);
  };
  const close = (): void => setAsked(false);

  /** Hands it to the app. */
  const send = (is: FilterVerb, value: FilterValue): void => {
    if (!draft || !field) return;
    const there = mineIn(base());
    const filter: Filter = { id: there?.id ?? draft.id, field: field.id, is, value };
    setPut(contentOf(filter));
    if (listOf(value).length === 0 && value !== null) store.remove(filter.id);
    else store.put(filter, draft.index);
  };
  const finish = (is: FilterVerb, value: FilterValue): void => {
    send(is, value);
    close();
  };

  /** One end or the only value has been given. */
  const give = (value: string | number): void => {
    if (!draft?.is || !field) return;
    if (draft.is !== "between") finish(draft.is, value);
    else if (draft.low !== null) finish("between", ends(draft.low, value));
    else {
      const old = mine?.field === field.id && mine.is === "between" ? mine.value : undefined;
      go({ ...draft, low: value, text: textOf(field, old, 1), turn: draft.turn + 1 });
    }
  };

  const fieldRows = (now: Draft): Row[] => {
    const rowOf = (one: FilterField): Row => ({
      id: `field ${one.id}`,
      label: one.label,
      field: one,
      goesOn: true,
      act: () => go(withField(now, one, base())),
    });
    if (!now.isNew) return find(fields, now.text, ({ label }) => label).map(rowOf);
    return offersFor(fields, now.text).map((offer): Row => {
      const { field: one } = offer;
      if (offer.kind === "field") return rowOf(one);
      if (offer.kind === "look")
        return {
          id: `look ${one.id}`,
          label: labels.lookIn(now.text.trim(), one.label),
          field: one,
          goesOn: true,
          act: () => go(withField(now, one, base(), now.text.trim())),
        };
      const { is, value } = offer;
      const isChoice = one.kind === "choice";
      const whole = { field: one.id, is, value: isChoice ? [String(value)] : value };
      const isOf = (other: Filter): boolean => other.field === one.id && other.is === "is";
      return {
        id: `whole ${one.id} ${value}`,
        label: write(whole, one, tongue).whole,
        field: one,
        isChosen: isChoice && filters.some((other) => isOf(other) && listOf(other.value).includes(value)),
        act: () => {
          const all = base();
          const there = isChoice ? all.find(isOf) : undefined;
          const next = there ? toggled(there.value, String(value)) : whole.value;
          const { id, index } = withField(now, one, all);
          if (there && listOf(next).length === 0) store.remove(there.id);
          else store.put({ ...whole, id, value: next }, index);
          close();
        },
      };
    });
  };

  const verbRows = (now: Draft, of: FilterField): Row[] =>
    find(verbsOf(of.kind), now.text, (is) => labels.verb(is, of.kind)).map((is) => ({
      id: `verb ${is}`,
      label: labels.verb(is, of.kind),
      isChosen: mine?.field === of.id && mine.is === is,
      goesOn: of.kind !== "yes" && !reworded(mine, of, is),
      act: () => {
        const whole = reworded(mineIn(base()), of, is);
        if (whole) finish(is, whole.value);
        else
          go({
            ...now,
            is,
            step: "value",
            low: null,
            text: mine?.field === of.id ? textOf(of, mine.value) : "",
            turn: now.turn + 1,
          });
      },
    }));

  const typedRows = (now: Draft, of: FilterField): Row[] => {
    const words = now.text.trim();
    const value = of.kind === "number" ? readNumber(words) : words || null;
    if (value === null || !now.is) return [];
    const isLow = now.is === "between" && now.low === null;
    const all: FilterValue = isLow ? value : now.low === null ? value : ends(now.low, value);
    const { whole } = write({ field: of.id, is: now.is, value: all }, of, tongue);
    return [{ id: "typed", label: isLow ? `${whole} ${labels.and} …` : whole, goesOn: isLow, act: () => give(value) }];
  };

  // Also while it leaves, so it isn't seen to empty.
  const isChoosing = draft?.step === "value" && field?.kind === "choice";
  const found = useOptions(isChoosing ? field : undefined, isChoosing ? draft.text : "", isOpen, learn);
  const chosen = mine && mine.field === field?.id ? listOf(mine.value) : [];

  const rowsOf = (now: Draft): Row[] => {
    if (now.step === "field") return fieldRows(now);
    if (!field) return [];
    if (now.step === "verb") return verbRows(now, field);
    if (field.kind === "text" || field.kind === "number") return typedRows(now, field);
    return found.options.map(({ value, label, count }) => ({
      id: `option ${value}`,
      label,
      count,
      isChosen: chosen.includes(value),
      act: () => {
        const there = mineIn(base());
        learn(field.id, [{ value, label }]);
        send(now.is ?? "is", toggled(there?.field === field.id ? there.value : undefined, value));
        if (now.text) go({ ...now, text: "", turn: now.turn + 1 });
        setPointed(`option ${value}`);
      },
    }));
  };
  const rows = draft ? rowsOf(draft) : [];
  const at = rows.findIndex(({ id }) => id === pointed);
  const current = draft?.step === "verb" ? rows.findIndex(({ isChosen }) => isChosen) : -1;
  const active = at >= 0 ? at : current >= 0 ? current : rows.length > 0 ? 0 : -1;

  /** The filter as far as it's written. */
  const drafted =
    draft?.field && field ? write({ field: field.id, is: draft.is ?? "is", value: draft.low }, field, tongue) : null;
  const soFar = drafted
    ? {
        ...drafted,
        verb: draft?.is ? drafted.verb : "",
        value:
          draft?.low === null || draft?.low === undefined ? "" : `${writeOne(draft.low, field, tongue)} ${labels.and}`,
      }
    : null;

  return {
    draft,
    field,
    isOpen,
    mine,
    soFar,
    rows,
    active,
    status: isChoosing ? found.status : ("ready" as const),
    retry: found.retry,
    chosen,
    openNew: (text?: string): void => open(start(base(), text)),
    openAt: (id: string, part: Part): void => {
      const all = base();
      const filter = all.find((one) => one.id === id);
      if (filter)
        open(
          reopen(
            all,
            filter,
            part,
            fields.find((one) => one.id === filter.field),
          ),
        );
    },
    close,
    give,
    point: setPointed,
    type: (text: string): void => {
      if (!draft) return;
      setDraft({ ...draft, text });
      setPointed(null);
    },
    /** One step back. False if there's none. */
    back: (): boolean => {
      if (!draft?.isNew || draft.step === "field") return false;
      if (draft.low !== null) go({ ...draft, low: null, text: "", turn: draft.turn + 1 });
      else go({ ...start(base()), turn: draft.turn + 1 });
      return true;
    },
  };
}

export type Builder = ReturnType<typeof useBuilder>;
