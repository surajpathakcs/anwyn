import type { ComponentProps, ReactElement } from "react";
import { FormValue, type Held } from "../internal/form-value";
import { useIsoLayoutEffect } from "../internal/ref";

interface FieldProps extends Pick<ComponentProps<typeof FormValue>, "name" | "required" | "disabled"> {
  held: Held;
  /** What's said while something has to be written and nothing is, else "". */
  missing: string;
  /** `isFirst`: of all that's wrong in the form. That one takes the focus. */
  onMissing: (isFirst: boolean) => void;
}

/** What a form reads, with our own words for the browser's check. */
export function Field({ held, missing, onMissing, ...rest }: FieldProps): ReactElement {
  useIsoLayoutEffect(() => held.ref.current?.setCustomValidity(missing), [held.ref, missing]);
  return (
    <FormValue
      {...held}
      {...rest}
      onInvalid={(event) => {
        event.preventDefault(); // the browser would point its message at something nobody can see
        const { form } = event.currentTarget;
        onMissing(form?.querySelector("input:invalid, select:invalid, textarea:invalid") === event.currentTarget);
      }}
    />
  );
}
