// The number and its country, and everyone who has to know of them.
import { useRef, useState, type RefObject } from "react";
import { useFormValue, type Held } from "../internal/form-value";
import { useHydrated } from "../internal/hydrated";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { refuse } from "../internal/refuse";
import type { Edit } from "../internal/typed-text";
import { useTypedText } from "../internal/use-typed-text";
import { countryFrom, nameOf } from "./choices";
import {
  isComplete,
  isTooLong,
  read,
  settle,
  take,
  understand,
  valueOf,
  write,
  type Dialled,
  type Reading,
} from "./dialled";
import { COUNTRIES, type Country } from "./numbering";
import type { PhoneFieldLabels, PhoneFieldProps } from "./types";

type Options = Pick<
  PhoneFieldProps,
  "value" | "defaultValue" | "onValueChange" | "country" | "countries" | "required" | "locale"
> & { labels: PhoneFieldLabels };

interface Phone {
  country: Country | undefined;
  /** Whether the code stands before the field, and isn't still being typed in it. */
  isApart: boolean;
  field: ReturnType<typeof useTypedText>;
  /** What a screen reader has to be told: a new country, or what wasn't taken. `count` tells one from the next. */
  news: { text: string; count: number } | null;
  held: Held;
  allowed: (country: Country) => boolean;
  pick: (id: string) => void;
  /** The focus has left the number. */
  settle: () => void;
}

/** What the browser would say of it, "" if it's right. */
function wrongWith(typed: string, reading: Reading, required: boolean, labels: PhoneFieldLabels): string {
  if (typed === "") return required ? labels.required : "";
  if (isComplete(reading)) return "";
  if (!reading.isTaken) return labels.elsewhere;
  return isTooLong(reading) ? labels.long : labels.incomplete;
}

export function usePhone(
  input: RefObject<HTMLInputElement | null>,
  box: RefObject<HTMLElement | null>,
  options: Options,
): Phone {
  const { value: given, defaultValue = "", country: wanted, countries, required = false, labels } = options;
  const hydrated = useHydrated();
  const allowed = (country: Country): boolean => countries === undefined || countries.includes(country.id);
  const isAllowed = (id: string | undefined): boolean => COUNTRIES.some((one) => one.id === id && allowed(one));

  // The server can't know where the visitor is, so the first render doesn't ask either.
  const here = hydrated && !isAllowed(wanted) ? countryFrom(document.documentElement.lang, navigator.languages) : "";
  const start = [wanted, here, countries?.length === 1 || hydrated ? countries?.find(isAllowed) : ""].find(isAllowed);
  const from = start ?? "";

  const [own, setOwn] = useState<Dialled>(() => read(given ?? defaultValue, from, allowed));
  const mine = own.chosen ? own : { ...own, chosen: from };
  const [news, setNews] = useState<Phone["news"]>(null);
  const isMine = given === undefined || valueOf(understand(mine, allowed)) === given;
  const dialled = isMine ? mine : read(given, mine.chosen, allowed);
  // The country stays when the app empties the field.
  const [last, setLast] = useState(given);
  if (given !== last) {
    setLast(given);
    if (!isMine) setOwn(dialled);
  }
  const reading = understand(dialled, allowed);
  const value = valueOf(reading);
  const { country } = reading;

  const now = useLatest({ dialled, defaultValue, from, onValueChange: options.onValueChange });
  const told = useRef("");
  /** The last country anyone saw there. */
  const seen = useRef("");
  useIsoLayoutEffect(() => {
    told.current = `${country?.id ?? ""} ${value}`;
    if (country) seen.current = country.id;
  });

  const wrong = wrongWith(dialled.typed, reading, required, labels);
  useIsoLayoutEffect(() => {
    input.current?.setCustomValidity(wrong);
  }, [input, wrong]);

  const put = (next: Dialled): void => {
    setOwn(next);
    const reading = understand(next, allowed);
    const value = valueOf(reading);
    const country = reading.country?.id ?? "";
    if (told.current === `${country} ${value}`) return;
    told.current = `${country} ${value}`;
    now.current.onValueChange?.(value, { country, complete: isComplete(reading) });
  };
  const { ask, held } = useFormValue([value], ([text]) => put(read(text, now.current.dialled.chosen, allowed)));
  const set = (next: Dialled): void => {
    ask([valueOf(understand(next, allowed))]);
    put(next);
  };

  const field = useTypedText(input, {
    written: write(dialled, reading),
    state: dialled,
    onEdit: (edit: Edit) => {
      const next = take(now.current.dialled, edit, allowed);
      const { country } = understand(next.dialled, allowed);
      let text = "";
      if (next.refused !== null) {
        refuse(box.current);
        text = labels.refused(next.refused);
      } else if (country && seen.current && country.id !== seen.current) {
        const locale = options.locale ?? (document.documentElement.lang || "en");
        text = labels.changed(`${nameOf(country.id, locale)} +${country.code}`);
      }
      if (text) setNews((last) => ({ text, count: (last?.count ?? 0) + 1 }));
      // Filled in by the browser, with nobody there to leave the field.
      const isLeft = input.current !== document.activeElement;
      set(isLeft ? settle(next.dialled, allowed) : next.dialled);
      return next.caret;
    },
    onRestore: set,
    onReset: () => put(read(now.current.defaultValue, now.current.from, allowed)),
  });

  return {
    country,
    isApart: reading.prefix === "",
    field,
    news,
    held,
    allowed,
    pick: (id) => {
      const { dialled } = now.current;
      // Of a number from elsewhere, nothing would be right there.
      const typed = understand(dialled, allowed).prefix ? "" : settle(dialled, allowed).typed;
      set({ chosen: id, isPicked: true, typed });
    },
    settle: () => put(settle(now.current.dialled, allowed)),
  };
}
