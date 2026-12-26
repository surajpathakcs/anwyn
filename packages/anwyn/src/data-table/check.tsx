import { useEffect, useRef, type ReactElement } from "react";

interface CheckProps {
  label: string;
  checked: boolean;
  mixed?: boolean;
  onPress: (shift: boolean) => void;
}

/** A checkbox that can be half on, and says whether Shift was held. */
export function Check({ label, checked, mixed = false, onPress }: CheckProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  });
  return (
    <label>
      <input
        ref={input}
        type="checkbox"
        aria-label={label}
        checked={checked}
        // A checkbox's change is its click, which knows about Shift.
        onChange={({ nativeEvent }) => onPress("shiftKey" in nativeEvent && nativeEvent.shiftKey === true)}
      />
    </label>
  );
}
