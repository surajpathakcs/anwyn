// The list that's open: which step it's at, its rows, and what choosing one does.
import { useState } from "react";
import { find } from "../internal/find";
import { ends, reopen, reworded, start, textOf, toggled, withField, type Draft, type Part } from "./draft";
import { offerRow, type Row } from "./offer-row";
import { readNumber } from "./number";
import { offersFor } from "./offers";
import { write, writeOne, type Tongue } from "./sentence";
import type { Filter, FilterField, FilterOption, FilterValue, FilterVerb } from "./types";
import type { Store } from "./use-filters";
import { useOptions } from "./use-options";
import { asksVerb, contentOf, freshId, listOf, verbsOf } from "./verbs";

interface Options {
  fields: readonly FilterField[];
  store: Store;
  tongue: Tongue;
  learn: (field: string, options: readonly FilterOption[]) => void;
}

export function useBuilder({ fields, store, tongue, learn }: Options) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isAsked, setAsked] = useState(false);
  /** The one whose list has left, and needs no rows. By name, or word of it that comes late would empty the next. */
  const [past, setPast] = useState<Draft | null>(null);
  const isGone = past === draft;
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
        (put === null ? undefined : all.find((one) => contentOf([one]) === put)))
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
    setPut(contentOf([filter]));
    if (listOf(value).length === 0 && value !== null) store.remove(filter);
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
      go({ ...draft, low: value, text: textOf(field, old, tongue.locale, 1), turn: draft.turn + 1 });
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
    return offersFor(fields, now.text, tongue).map((offer) =>
      offer.kind === "field"
        ? rowOf(offer.field)
        : offerRow(offer, {
            store,
            tongue,
            close,
            onLook: (one, is, text) => {
              const next = withField(now, one, base(), text);
              // Another verb than the one there is makes another filter.
              const own = { is, id: freshId(one.id, base()), index: base().length };
              go(next.is === is ? next : { ...next, ...own });
            },
          }),
    );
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
            text: mine?.field === of.id ? textOf(of, mine.value, tongue.locale) : "",
            turn: now.turn + 1,
          });
      },
    }));

  const typedRows = (now: Draft, of: FilterField): Row[] => {
    const words = now.text.trim();
    const value = of.kind === "number" ? readNumber(words, tongue.locale, of.unit) : words || null;
    if (value === null || !now.is) return [];
    const isLow = now.is === "between" && now.low === null;
    const all: FilterValue = isLow ? value : now.low === null ? value : ends(now.low, value);
    const { whole } = write({ field: of.id, is: now.is, value: all }, of, tongue);
    return [{ id: "typed", label: isLow ? `${whole} ${labels.and} …` : whole, goesOn: isLow, act: () => give(value) }];
  };

  // Also while it leaves, so it isn't seen to empty.
  const isChoosing = draft?.step === "value" && field?.kind === "choice";
  const found = useOptions(isChoosing ? field : undefined, isChoosing ? draft.text : "", isOpen, !isGone, learn);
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
  const rows = draft && !isGone ? rowsOf(draft) : [];
  const at = rows.findIndex(({ id }) => id === pointed);
  const current = draft?.step === "verb" ? rows.findIndex(({ isChosen }) => isChosen) : -1;
  const active = at >= 0 ? at : current >= 0 ? current : rows.length > 0 ? 0 : -1;

  const canGoBack =
    draft?.isNew === true &&
    draft.step !== "field" &&
    (fields.length > 1 || (draft.step === "value" && field !== undefined && asksVerb(field.kind)));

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
    /** With one field there's nothing to choose first, unless what's typed may be more than its name. */
    openNew: (text = ""): void => {
      if (fields.length === 0) return;
      const now = start(base(), text);
      const isPlain = fields.length === 1 && (text === "" || !asksVerb(fields[0].kind));
      open(isPlain ? { ...withField(now, fields[0], base(), text), turn: 0 } : now);
    },
    /** Its last trace has left the page. */
    leave: (): void => setPast(draft),
    canGoBack,
    openAt: (id: string, part: Part): void => {
      const filter = store.find(id);
      const of = fields.find((one) => one.id === filter?.field);
      const text = filter && of && part === "value" ? textOf(of, filter.value, tongue.locale) : "";
      if (filter) open(reopen(base(), filter, part, text));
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
      if (!draft || !canGoBack) return false;
      if (draft.low !== null) go({ ...draft, low: null, text: "", turn: draft.turn + 1 });
      else if (fields.length === 1) go({ ...withField(start(base()), fields[0], base()), turn: draft.turn + 1 });
      else go({ ...start(base()), turn: draft.turn + 1 });
      return true;
    },
  };
}

export type Builder = ReturnType<typeof useBuilder>;
