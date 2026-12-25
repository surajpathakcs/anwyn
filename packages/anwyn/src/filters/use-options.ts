// A choice's options, when they have to be asked for: slowly, out of order, in vain or for ever.
import { useEffect, useRef, useState } from "react";
import { useLatest } from "../internal/ref";
import { lookUp, usable } from "./lookup";
import type { Filter, FilterField, FilterOption } from "./types";
import { listOf } from "./verbs";

/** Typing has to pause this long before the next question (ms). */
const PAUSE = 120;
/** An answer that takes longer than this isn't coming (ms). */
const TOO_LONG = 12_000;

type Search = (query: string, signal: AbortSignal) => Promise<readonly FilterOption[]>;

/** Asks once. Rejects when it fails, takes too long or answers with something else than a list. */
function askFor(search: Search, query: string, stop: AbortController): Promise<readonly FilterOption[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("too long"));
      stop.abort();
    }, TOO_LONG);
    stop.signal.addEventListener("abort", () => clearTimeout(timer));
    new Promise<readonly FilterOption[]>((answer) => answer(search(query, stop.signal)))
      .then((options) => {
        if (Array.isArray(options)) resolve(usable(options));
        else reject(new Error("no list"));
      }, reject)
      .finally(() => clearTimeout(timer));
  });
}

export interface Found {
  status: "ready" | "loading" | "failed";
  options: readonly FilterOption[];
  retry: () => void;
}

interface Reply {
  field: string;
  query: string;
  options: readonly FilterOption[];
  isFailed: boolean;
}

const NONE: readonly FilterOption[] = [];

/**
 * `field` is the choice being made, if one is. Nothing is asked unless `isOpen`, and nothing found unless `isShown`.
 * `onFound` hears of every answer.
 */
export function useOptions(
  field: FilterField | undefined,
  query: string,
  isOpen: boolean,
  isShown: boolean,
  onFound: (field: string, options: readonly FilterOption[]) => void,
): Found {
  const source = field?.kind === "choice" ? field.options : undefined;
  const isAsked = typeof source === "function";
  const id = isAsked && field ? field.id : null;
  const text = query.trim();
  const [reply, setReply] = useState<Reply | null>(null);
  const [tries, setTries] = useState(0);
  const latest = useLatest({ source, onFound });
  // An old answer is a good start the next time it's opened. An old failure isn't.
  if (reply && (reply.field !== id || (reply.isFailed && !isOpen))) setReply(null);

  useEffect(() => {
    if (id === null || !isOpen) return;
    const stop = new AbortController();
    let isWanted = true;
    const answer = (options: readonly FilterOption[] | null): void => {
      if (!isWanted) return;
      if (options) latest.current.onFound(id, options);
      setReply((was) => ({
        field: id,
        query: text,
        options: options ?? was?.options ?? [],
        isFailed: options === null,
      }));
    };
    const ask = (): void => {
      const search = latest.current.source;
      if (typeof search === "function") askFor(search, text, stop).then(answer, () => answer(null));
    };
    const timer = text ? setTimeout(ask, PAUSE) : undefined;
    if (!text) ask();
    return () => {
      isWanted = false;
      clearTimeout(timer);
      stop.abort();
    };
  }, [id, text, isOpen, tries, latest]);

  const retry = (): void => {
    setReply(null);
    setTries((count) => count + 1);
  };
  if (!isAsked) return { status: "ready", options: source && isShown ? lookUp(source, text) : NONE, retry };
  if (reply?.field === id && reply.query === text)
    return { status: reply.isFailed ? "failed" : "ready", options: reply.isFailed ? [] : reply.options, retry };
  // Meanwhile, whatever of the last answer still fits.
  return { status: "loading", options: isShown ? lookUp(reply?.options ?? NONE, text) : NONE, retry };
}

type Names = ReadonlyMap<string, string>;
const at = (field: string, value: string): string => JSON.stringify([field, value]);

/** What the options are called that had to be asked for. A filter from the address only has their values. */
export function useNames(fields: readonly FilterField[], filters: readonly Filter[]) {
  const [names, setNames] = useState<Names>(new Map());

  const learn = (field: string, options: readonly FilterOption[]): void =>
    setNames((was) => {
      const news = options.filter(({ value, label }) => was.get(at(field, value)) !== label);
      return news.length > 0
        ? new Map([...was, ...news.map((one) => [at(field, one.value), one.label] as const)])
        : was;
    });

  const nameOf = (field: FilterField, value: string): string => {
    const known =
      field.kind === "choice" && typeof field.options !== "function"
        ? field.options.find((option) => option.value === value)?.label
        : names.get(at(field.id, value));
    return known ?? value;
  };

  // Asked once for each field that has a nameless value, for whatever it gives when nothing is typed.
  const nameless = [
    ...new Set(
      filters
        .filter(({ field: id, value }) => {
          const field = fields.find((one) => one.id === id);
          return (
            field?.kind === "choice" &&
            typeof field.options === "function" &&
            listOf(value).some((one) => !names.has(at(id, String(one))))
          );
        })
        .map(({ field }) => field),
    ),
  ];
  const asked = useRef(new Set<string>());
  const latest = useLatest({ fields, learn });
  const wanted = JSON.stringify(nameless);
  useEffect(() => {
    const done = asked.current;
    const stops = (JSON.parse(wanted) as string[]).flatMap((id) => {
      const field = latest.current.fields.find((one) => one.id === id);
      if (done.has(id) || field?.kind !== "choice" || typeof field.options !== "function") return [];
      done.add(id);
      const stop = new AbortController();
      let isOver = false;
      askFor(field.options, "", stop).then(
        (options) => {
          isOver = true;
          if (!stop.signal.aborted) latest.current.learn(id, options);
        },
        () => {
          isOver = true;
        },
      );
      return [
        () => {
          stop.abort();
          // Stopped halfway, so it may be asked again.
          if (!isOver) done.delete(id);
        },
      ];
    });
    return () => stops.forEach((stop) => stop());
  }, [wanted, latest]);

  return { learn, nameOf };
}
