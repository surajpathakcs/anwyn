import { useEffect, useRef, type ReactElement } from "react";
import { useLatest } from "../internal/ref";
import { srOnly } from "../internal/sr-only";

interface FieldProps {
  name: string;
  form: string | undefined;
  value: string;
  required: boolean;
  disabled: boolean;
  /** Called when the form can't be sent because nothing is chosen. */
  onMissing: () => void;
  onReset: () => void;
}

/** What the form sees: a native select that only ever holds the chosen value. */
export function Field({ name, form, value, required, disabled, onMissing, onReset }: FieldProps): ReactElement {
  const field = useRef<HTMLSelectElement>(null);
  const reset = useLatest(onReset);

  useEffect(() => {
    const owner = field.current?.form;
    const listener = (): void => reset.current();
    owner?.addEventListener("reset", listener);
    return () => owner?.removeEventListener("reset", listener);
  }, [form, reset]);

  return (
    <select
      ref={field}
      name={name}
      form={form}
      required={required}
      disabled={disabled}
      tabIndex={-1}
      aria-hidden="true"
      style={srOnly}
      onInvalid={(event) => {
        event.preventDefault(); // the browser would point its message at something nobody can see
        onMissing();
      }}
    >
      <option value={value} />
    </select>
  );
}
