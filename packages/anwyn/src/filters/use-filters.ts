// The filters themselves, and the steps that change them.
import { useRef, useState } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { trace } from "./steps";
import type { Filter, FiltersProps } from "./types";
import { SEARCH, contentOf, keyOf } from "./verbs";

/** How long the app may take to hand back what was asked for before the next step no longer counts on it (ms). */
const PATIENCE = 1000;
const NONE: readonly Filter[] = [];

interface Ask {
  /** What it says. The app may give the filters other ids. */
  key: string;
  value: readonly Filter[];
  at: number;
}

interface Options extends Pick<FiltersProps, "value" | "defaultValue" | "onValueChange"> {
  /** What there is to say once the page shows a change that was asked for. */
  tell: (before: readonly Filter[], now: readonly Filter[]) => string;
}

export function useFilters({ value, defaultValue = NONE, onValueChange, tell }: Options) {
  const [own, setOwn] = useState(defaultValue);
  const filters = value ?? own;
  const key = keyOf(filters);
  const content = contentOf(filters);
  const [shown, setShown] = useState({ key, content, filters });
  /** Asked for and not here yet, the oldest first. */
  const [asks, setAsks] = useState<readonly Ask[]>([]);
  const [said, setSaid] = useState({ text: "", count: 0 });
  /** The step that can be taken back. */
  const [past, setPast] = useState<{ before: readonly Filter[]; after: string; kind: "clear" | "remove" } | null>(null);

  const say = (text: string): void => setSaid((was) => ({ text, count: was.count + 1 }));

  if (shown.key !== key) setShown({ key, content, filters });
  if (shown.content !== content) {
    const answered = asks.findIndex((ask) => ask.key === content);
    // Anything else is the app's own doing, and what was asked before that no longer holds.
    setAsks(answered < 0 ? [] : asks.slice(answered + 1));
    if (asks.length > 0) say(tell(shown.filters, filters));
    if (past && past.after !== content && !asks.some((ask) => ask.key === past.after)) setPast(null);
  }

  /** Whether the app answers at once. Then no answer is a refusal. One that was ever late may be late again. */
  const pace = useRef<"unknown" | "prompt" | "late">("unknown");
  const waiting = useRef({ count: 0, isNew: false });
  useIsoLayoutEffect(() => {
    const { count, isNew } = waiting.current;
    waiting.current = { count: asks.length, isNew: false };
    if (isNew) {
      if (asks.length === 0 && pace.current === "unknown") pace.current = "prompt";
    } else if (asks.length < count) pace.current = "late";
  });

  /** What the next step starts from: quick steps follow one another faster than an app may answer. */
  const base = (): readonly Filter[] => {
    const last = asks.at(-1);
    return last && pace.current !== "prompt" && performance.now() - last.at < PATIENCE ? last.value : filters;
  };

  const change = (next: readonly Filter[], undoable?: "clear" | "remove"): void => {
    const before = base();
    const to = contentOf(next);
    if (to === contentOf(before)) return;
    setPast(undoable ? { before, after: to, kind: undoable } : null);
    setAsks([...asks, { key: to, value: next, at: performance.now() }]);
    waiting.current.isNew = true;
    setOwn(next);
    onValueChange?.([...next]);
  };

  const cleared = past?.kind === "clear" ? past.after : null;
  return {
    filters,
    said,
    say,
    base,
    find: (id: string): Filter | undefined => trace(id, filters, base()),
    /** Puts a filter in the place of the one with its id, or at `index`. */
    put: (filter: Filter, index: number): void => {
      const now = base();
      const at = now.findIndex(({ id }) => id === filter.id);
      if (at < 0) change([...now.slice(0, index), filter, ...now.slice(index)]);
      else change(now.map((one, i) => (i === at ? filter : one)));
    },
    /** By the id it has on the page, or one of `base` itself. */
    remove: (which: string | Filter): void => {
      const now = base();
      const gone = typeof which === "string" ? trace(which, filters, now) : now.find(({ id }) => id === which.id);
      change(
        now.filter((one) => one !== gone),
        "remove",
      );
    },
    /** What's in the search box stays: it has a cross of its own. */
    clear: (): void =>
      change(
        base().filter(({ field }) => field === SEARCH),
        "clear",
      ),
    search: (text: string): void => {
      const others = base().filter(({ field }) => field !== SEARCH);
      change(text.trim() ? [{ id: "search", field: SEARCH, is: "has", value: text }, ...others] : others);
    },
    /** Whether all of them were just cleared. */
    isCleared: cleared === content,
    undo: (): void => {
      if (past?.after === contentOf(base())) change(past.before);
    },
  };
}

export type Store = ReturnType<typeof useFilters>;
