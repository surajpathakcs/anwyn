import type { ReactElement } from "react";
import type { Held } from "../internal/form-value";

const keep = (option: HTMLOptionElement | null): void => {
  if (option) option.defaultSelected = true;
};

interface TagsValueProps extends Held {
  name: string;
  form?: string;
  disabled?: boolean;
  autoComplete?: string;
}

/** `FormValue` from internal/form-value, for values of which two may be the same: it keys its options by value. */
export function TagsValue({ ref, values, onTake, ...rest }: TagsValueProps): ReactElement {
  return (
    <select
      {...rest}
      ref={ref}
      multiple
      value={values}
      data-anwyn-value=""
      style={{ display: "none" }}
      onChange={(event) => {
        const found = Array.from(event.currentTarget.selectedOptions, (option) => option.value);
        if (found.length !== values.length || found.some((value, i) => value !== values[i])) onTake?.(found);
      }}
    >
      {values.map((value, index) => (
        <option key={index} value={value} ref={keep} />
      ))}
    </select>
  );
}
