// The input a form reads: out of sight, but one the browser will still check, unlike type="hidden".

import { useEffect, useRef, type ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import { useLatest } from "../internal/ref";

interface FormValueProps {
  name: string | undefined;
  value: string;
  disabled: boolean;
  /** The message while something required is missing, else "". */
  missing: string;
  onInvalid: () => void;
  onReset: () => void;
}

export function FormValue({ name, value, disabled, missing, onInvalid, onReset }: FormValueProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const reset = useLatest(onReset);
  useEffect(() => input.current?.setCustomValidity(missing), [missing]);
  useEffect(() => {
    const heard = (event: Event): void => {
      if (event.target === input.current?.form && !event.defaultPrevented) reset.current();
    };
    document.addEventListener("reset", heard);
    return () => document.removeEventListener("reset", heard);
  }, [reset]);

  return (
    <input
      ref={input}
      style={srOnly}
      name={name}
      value={value}
      disabled={disabled}
      tabIndex={-1}
      aria-hidden="true"
      onChange={() => {}}
      onInvalid={(event) => {
        // Said beneath the pad instead of in the browser's bubble.
        event.preventDefault();
        if (
          event.currentTarget.form?.querySelector("input:invalid, select:invalid, textarea:invalid") ===
          event.currentTarget
        )
          onInvalid();
      }}
    />
  );
}
