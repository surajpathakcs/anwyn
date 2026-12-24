import { useEffect, useRef, useState, type ReactElement, type RefObject } from "react";
import { useHighlight } from "../internal/highlight";
import { srOnly } from "../internal/sr-only";
import type { Choice } from "./choices";
import type { PhoneFieldLabels } from "./types";
import type { Picker } from "./use-picker";

/** How long typing has to stop before the number of results is said, in milliseconds. */
const PAUSE = 400;

interface CountryListProps {
  id: string;
  picker: Picker;
  current: string;
  labels: PhoneFieldLabels;
  panel: RefObject<HTMLDivElement | null>;
  query: RefObject<HTMLInputElement | null>;
}

/** The countries to choose from, with a search above them. In the page only while it's open. */
export function CountryList({ id, picker, current, labels, panel, query }: CountryListProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  const { first, rest, active, text } = picker;
  const activeId = active === undefined ? undefined : `${id}-${active}`;
  useHighlight(list, activeId, `${text}\n${first.length + rest.length}`);

  const count = first.length + rest.length;
  const found = count === 0 ? labels.empty : labels.results(count);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!text.trim()) return;
    const timer = setTimeout(() => setSaid(found), PAUSE);
    return () => clearTimeout(timer);
  }, [text, found]);

  const row = (choice: Choice): ReactElement => (
    <div
      key={choice.id}
      id={`${id}-${choice.id}`}
      role="option"
      aria-selected={choice.id === current}
      className="anwyn-phone-row"
      // Not on enter: rows also pass under a resting mouse when the list scrolls.
      onPointerMove={() => {
        if (choice.id !== active) picker.point(choice.id);
      }}
      onClick={() => picker.pick(choice.id)}
    >
      <span className="anwyn-phone-plate" aria-hidden="true">
        {choice.id}
      </span>
      <span className="anwyn-phone-name">{choice.name}</span>
      <span className="anwyn-phone-code" dir="ltr">
        +{choice.code}
      </span>
    </div>
  );

  return (
    <div
      ref={panel}
      popover="manual"
      tabIndex={-1}
      className="anwyn-phone-panel"
      data-anwyn-leaving={picker.phase === "leaving" ? "" : undefined}
      onKeyDown={picker.onKeyDown}
      // What's searched for is no answer of the form's.
      onChange={(event) => event.stopPropagation()}
    >
      <div className="anwyn-phone-search">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.25" />
          <path d="m10.25 10.25 3 3" />
        </svg>
        <input
          ref={query}
          type="text"
          role="combobox"
          // It belongs to no form, so none sends it, keeps it or judges it.
          form=""
          aria-label={labels.search}
          placeholder={labels.search}
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={text}
          onChange={(event) => picker.type(event.currentTarget.value)}
        />
      </div>
      <div ref={list} className="anwyn-phone-list">
        {active === undefined ? null : <div className="anwyn-phone-mark" aria-hidden="true" />}
        <div role="listbox" id={`${id}-list`} aria-label={labels.country}>
          {first.length ? (
            <div role="presentation" className="anwyn-phone-first">
              {first.map(row)}
            </div>
          ) : null}
          {rest.map(row)}
        </div>
        {count === 0 ? <p className="anwyn-phone-empty">{labels.empty}</p> : null}
      </div>
      <span aria-live="polite" style={srOnly}>
        {said}
      </span>
    </div>
  );
}
