import { useRef, type ReactElement, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useIsoLayoutEffect } from "../internal/ref";

interface FieldProps {
  id: string;
  input: RefObject<HTMLInputElement | null>;
  /** The form field it stands for. */
  name: string | undefined;
  label: string;
  /** What the field reads. */
  text: string;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  describedBy: string | undefined;
  /** What the form is told is wrong, "" if nothing. */
  fault: string;
  /** Returns what the form is told is wrong with it. */
  onType: (text: string) => string;
  /** Read what was typed. */
  onCommit: () => void;
  onOpen: () => void;
  onInvalid: (message: string) => void;
}

/** The one typed time. The browser's own validation sees what is wrong with it. */
export function Field(props: FieldProps): ReactElement {
  const { input, fault, onCommit, onOpen } = props;
  const message = useRef(fault);
  useIsoLayoutEffect(() => {
    message.current = fault;
    input.current?.setCustomValidity(fault);
  });

  return (
    <>
      <input
        ref={input}
        id={props.id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        placeholder=" "
        value={props.text}
        data-anwyn-field={props.name}
        required={props.required}
        disabled={props.disabled}
        aria-invalid={props.invalid || undefined}
        aria-describedby={props.describedBy}
        onChange={(event) => {
          // The form is told at once, so that sending it now can't pass. Nothing is shown until it's left.
          const field = event.currentTarget;
          field.setCustomValidity(props.onType(field.value));
        }}
        onBlur={onCommit}
        onKeyDown={(event) => {
          // Before the form it may send reads it.
          if (event.key === "Enter") flushSync(onCommit);
          else if (event.key === "ArrowDown") {
            event.preventDefault();
            flushSync(onCommit);
            onOpen();
          }
        }}
        onInvalid={(event) => {
          event.preventDefault(); // the message goes under the field, in our own words
          props.onInvalid(event.currentTarget.validationMessage);
          // The browser tells every wrong field; only the first one takes the focus.
          const first = event.currentTarget.form?.querySelector(":is(input, select, textarea):invalid");
          if (first === event.currentTarget) event.currentTarget.focus();
        }}
      />
      <label htmlFor={props.id}>{props.label}</label>
    </>
  );
}
