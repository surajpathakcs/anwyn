import { useMemo, useRef, useState, type ReactElement, type RefObject } from "react";
import { useClickType } from "../internal/click-type";
import { useHydrated } from "../internal/hydrated";
import { choicesIn, nameOf } from "./choices";
import { CountryList } from "./country-list";
import type { Country } from "./numbering";
import type { PhoneFieldLabels, PhoneFieldProps } from "./types";
import { usePicker } from "./use-picker";

interface CountryButtonProps extends Pick<PhoneFieldProps, "countries" | "favorites" | "disabled"> {
  id: string;
  country: Country | undefined;
  /** The field, which the list opens beside. */
  box: RefObject<HTMLElement | null>;
  input: RefObject<HTMLInputElement | null>;
  ownLocale: string | undefined;
  labels: PhoneFieldLabels;
  onPick: (id: string) => void;
}

const none: readonly string[] = [];

/** The country's two letters, and the list they open. */
export function CountryButton(props: CountryButtonProps): ReactElement {
  const { id, country, countries, favorites = none, disabled, box, input, ownLocale, labels, onPick } = props;
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const query = useRef<HTMLInputElement>(null);
  const click = useClickType();
  const hydrated = useHydrated();
  // A server may name them otherwise than the browser does, so names come after the first render.
  const locale = hydrated ? (ownLocale ?? (document.documentElement.lang || "en")) : null;
  const [isWanted, setWanted] = useState(false);
  const choices = useMemo(
    () => (isWanted ? choicesIn(locale ?? "en", (one) => countries === undefined || countries.includes(one.id)) : []),
    [isWanted, locale, countries],
  );
  const toNumber = (): void => input.current?.focus({ preventScroll: true });
  const picker = usePicker({
    box,
    button,
    panel,
    query,
    choices,
    favorites,
    current: country?.id ?? "",
    onPick: (picked) => {
      onPick(picked);
      toNumber();
    },
    onPast: toNumber,
  });
  const isOpen = picker.phase === "open";
  const name = country && locale !== null ? `${nameOf(country.id, locale)} +${country.code}` : "";

  return (
    <>
      <button
        ref={button}
        type="button"
        className="anwyn-phone-country"
        disabled={disabled}
        aria-label={name ? `${labels.country}: ${name}` : labels.country}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${id}-list` : undefined}
        onPointerDown={click.onPointerDown}
        onClick={(event) => {
          setWanted(true);
          picker.toggle(click.typeOf(event) === "touch");
        }}
        onKeyDown={(event) => {
          if (isOpen || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
          event.preventDefault();
          setWanted(true);
          picker.toggle(false);
        }}
      >
        <span className="anwyn-phone-plate">{country?.id}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
        </svg>
      </button>
      {picker.phase === "closed" ? null : (
        <CountryList id={id} picker={picker} current={country?.id ?? ""} labels={labels} panel={panel} query={query} />
      )}
    </>
  );
}
