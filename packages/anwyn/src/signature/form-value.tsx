// The field a form reads, with the browser's own check that something required isn't missing.

import { useEffect, type ComponentProps, type ReactElement, type RefObject } from "react";
import { FormValue as Value } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface FormValueProps extends Omit<ComponentProps<typeof Value>, "onInvalid" | "ref"> {
  ref: RefObject<HTMLSelectElement | null>;
  /** The message while something required is missing, else "". */
  missing: string;
  onInvalid: () => void;
  onReset: () => void;
}

export function FormValue({ ref, missing, onInvalid, onReset, ...rest }: FormValueProps): ReactElement {
  const reset = useLatest(onReset);
  useIsoLayoutEffect(() => ref.current?.setCustomValidity(missing), [ref, missing]);
  useEffect(() => {
    const heard = (event: Event): void => {
      if (event.target === ref.current?.form && !event.defaultPrevented) reset.current();
    };
    document.addEventListener("reset", heard);
    return () => document.removeEventListener("reset", heard);
  }, [ref, reset]);

  return (
    <Value
      {...rest}
      ref={ref}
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
