import { useEffect, useRef, useState, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { useLatest } from "../internal/ref";

interface FieldProps {
  id: string;
  label: string;
  /** How the chosen day is written, "" for none. */
  text: string;
  /** The chosen day itself: typing is forgotten when it changes. */
  value: string;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  describedBy: string | undefined;
  /** Takes what was typed. Returns what is wrong with it, or "". */
  onType: (text: string) => string;
  /** What is wrong with what stands in the field, or "" once it's right. */
  onProblem: (problem: string) => void;
  /** Asked to open the calendar from the keyboard. */
  onOpen: () => void;
  /** Said when the form is sent without it. */
  missing: string;
}

/** One typed date. It tidies itself once you leave it. */
export function Field(props: FieldProps): ReactElement {
  const { id, label, text, value, required, disabled, invalid, describedBy, onType, onProblem, onOpen, missing } =
    props;
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ text: string; value: string } | null>(null);
  const shown = draft?.value === value ? draft.text : text;

  // A day chosen some other way settles whatever was wrong.
  const problem = useLatest(onProblem);
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    input.current?.setCustomValidity("");
    problem.current("");
  }, [value, problem]);

  const commit = (): void => {
    if (draft?.value !== value) return;
    const wrong = draft.text === text ? "" : onType(draft.text);
    // Nor can the form be sent with it.
    input.current?.setCustomValidity(wrong);
    if (!wrong) setDraft(null);
    onProblem(wrong);
  };

  return (
    <div className="anwyn-date-cell">
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={shown}
        required={required}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder="—"
        onChange={(event) => {
          event.currentTarget.setCustomValidity("");
          setDraft({ text: event.currentTarget.value, value });
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          // Before the form it may send reads it.
          if (event.key === "Enter") flushSync(commit);
          else if (event.key === "ArrowDown") {
            event.preventDefault();
            commit();
            onOpen();
          }
        }}
        onInvalid={(event) => {
          event.preventDefault(); // the message goes under the field, in our own words
          onProblem(event.currentTarget.validity.customError ? event.currentTarget.validationMessage : missing);
          // The browser tells every wrong field; only the first one takes the focus.
          const first = event.currentTarget.form?.querySelector(":is(input, select, textarea):invalid");
          if (first === event.currentTarget) event.currentTarget.focus();
        }}
      />
    </div>
  );
}
