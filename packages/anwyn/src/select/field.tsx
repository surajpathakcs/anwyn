import { useEffect, type ComponentProps, type ReactElement, type RefObject } from "react";
import { FormValue } from "../internal/form-value";
import { useLatest } from "../internal/ref";

interface FieldProps extends Omit<ComponentProps<typeof FormValue>, "onInvalid" | "ref"> {
  ref: RefObject<HTMLSelectElement | null>;
  /** Called when the form can't be sent because nothing is chosen. */
  onMissing: () => void;
  onReset: () => void;
}

/** What the form sees. */
export function Field({ ref, onMissing, onReset, ...rest }: FieldProps): ReactElement {
  const reset = useLatest(onReset);

  useEffect(() => {
    const owner = ref.current?.form;
    const listener = (): void => reset.current();
    owner?.addEventListener("reset", listener);
    return () => owner?.removeEventListener("reset", listener);
  }, [ref, rest.form, reset]);

  return (
    <FormValue
      {...rest}
      ref={ref}
      onInvalid={(event) => {
        event.preventDefault(); // the browser would point its message at something nobody can see
        onMissing();
      }}
    />
  );
}
