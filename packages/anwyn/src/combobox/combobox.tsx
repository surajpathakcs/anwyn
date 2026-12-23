import { useState, type ReactElement } from "react";
import { Base } from "./base";
import type { ComboboxProps, MultiComboboxProps } from "./types";

/** A field you type in to find one thing. */
export function Combobox({ value, defaultValue = "", onValueChange, ...rest }: ComboboxProps): ReactElement {
  const [own, setOwn] = useState(defaultValue);
  const now = value ?? own;
  return (
    <Base
      {...rest}
      multiple={false}
      values={now ? [now] : []}
      onValues={(next) => {
        const one = next.at(0) ?? "";
        setOwn(one);
        onValueChange?.(one);
      }}
      onReset={() => setOwn(defaultValue)}
    />
  );
}

const NONE: readonly string[] = [];

/** The same for several, each a tag in the field. */
export function MultiCombobox({
  value,
  defaultValue = NONE,
  onValueChange,
  ...rest
}: MultiComboboxProps): ReactElement {
  const [own, setOwn] = useState(defaultValue);
  return (
    <Base
      {...rest}
      multiple
      values={value ?? own}
      onValues={(next) => {
        setOwn(next);
        onValueChange?.(next);
      }}
      onReset={() => setOwn(defaultValue)}
    />
  );
}
