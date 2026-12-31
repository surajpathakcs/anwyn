import { useRef, useState, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { useClickType } from "../internal/click-type";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface FieldProps {
  id: string;
  /** The form field it stands for. */
  name: string | undefined;
  label: string;
  /** How the chosen day is written, "" for none. */
  text: string;
  /** The chosen day itself: typing is forgotten when it changes. */
  value: string;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  /** The open calendar is asking for this one. */
  asked?: boolean;
  describedBy: string | undefined;
  /** Takes what was typed. Returns what is wrong with it, or "". */
  onType: (text: string) => string;
  /** What is wrong with what stands in the field, or "" once it's right. */
  onProblem: (problem: string) => void;
  /** Asked to open the calendar. `typing` when the caret should stay in the field. */
  onOpen: (typing: boolean) => void;
  /** Asked to close it. Returns whether it was open. */
  onShut: () => boolean;
  /** Said when the form is sent without it. */
  missing: string;
}

/** One typed date. It tidies itself once you leave it. */
export function Field(props: FieldProps): ReactElement {
  const { id, name, label, text, value, required, disabled, invalid, asked, describedBy, missing } = props;
  const { onType, onProblem, onOpen, onShut } = props;
  const input = useRef<HTMLInputElement>(null);
  const click = useClickType();
  const [draft, setDraft] = useState<{ text: string; value: string } | null>(null);
  const shown = draft?.value === value ? draft.text : text;

  /** What is wrong with what was typed. The form can't be sent with it, nor with nothing where a day is required. */
  const fault = useRef("");
  const rule = (el: HTMLInputElement): void =>
    el.setCustomValidity(fault.current || (required && !el.value.trim() ? missing : ""));

  // A day chosen some other way settles whatever was wrong.
  const problem = useLatest(onProblem);
  const last = useRef(value);
  useIsoLayoutEffect(() => {
    if (last.current === value) return;
    last.current = value;
    fault.current = "";
    problem.current("");
  }, [value, problem]);
  useIsoLayoutEffect(() => {
    if (input.current) rule(input.current);
  });

  const commit = (): void => {
    if (draft?.value !== value) return;
    const wrong = draft.text === text ? "" : onType(draft.text);
    fault.current = wrong;
    if (input.current) rule(input.current);
    if (!wrong) setDraft(null);
    onProblem(wrong);
  };

  return (
    <div className="anwyn-date-cell" data-anwyn-asked={asked ? "" : undefined} onPointerDown={click.onPointerDown}>
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={shown}
        data-anwyn-field={name}
        required={required}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder="—"
        onChange={(event) => {
          fault.current = "";
          rule(event.currentTarget);
          setDraft({ text: event.currentTarget.value, value });
        }}
        onBlur={commit}
        onClick={(event) => {
          // With a finger the calendar takes over, or the keyboard would cover it.
          if (event.detail > 0) onOpen(click.typeOf(event) === "mouse");
        }}
        onKeyDown={(event) => {
          // Before the form it may send reads it.
          if (event.key === "Enter") {
            flushSync(commit);
            onShut();
          } else if (event.key === "Escape") {
            // A dialog around it stays open.
            if (onShut()) {
              event.preventDefault();
              event.stopPropagation();
            }
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            commit();
            onOpen(false);
          }
        }}
        onInvalid={(event) => {
          event.preventDefault(); // the message goes under the field, in our own words
          onProblem(event.currentTarget.validationMessage);
          // The browser tells every wrong field; only the first one takes the focus.
          const first = event.currentTarget.form?.querySelector(":is(input, select, textarea):invalid");
          if (first === event.currentTarget) event.currentTarget.focus();
        }}
      />
    </div>
  );
}
