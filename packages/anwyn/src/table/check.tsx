import { useEffect, useRef, type ReactElement } from "react";

interface CheckProps {
  /** Its name, where no words beside it say so. */
  label?: string;
  checked: boolean;
  mixed?: boolean;
  onClick: (shift: boolean) => void;
}

/** A checkbox that can be half on, and says whether Shift was held. */
export function Check({ label, checked, mixed = false, onClick }: CheckProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  });
  return (
    <input
      ref={input}
      type="checkbox"
      aria-label={label}
      checked={checked}
      // The change event of a checkbox is its click, which knows about Shift.
      onChange={(event) => onClick((event.nativeEvent as unknown as { shiftKey?: boolean }).shiftKey === true)}
    />
  );
}
