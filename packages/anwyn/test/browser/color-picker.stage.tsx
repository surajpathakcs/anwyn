import { useState, type ReactNode } from "react";
import { ColorField, ColorPicker, type ColorPickerProps } from "../../dist/color-picker.js";

interface StageProps {
  picker?: Partial<ColorPickerProps>;
  field?: Partial<ColorPickerProps>;
  dir?: "ltr" | "rtl";
}

const swatches = [{ color: "#7a5a7e", label: "Heather" }, { color: "#4c6a4e", label: "Moss" }, "#48596a"];

/** A picker and a field in a form, with what they said beneath. */
export function Stage({ picker, field, dir }: StageProps): ReactNode {
  const [value, setValue] = useState("");
  const [kept, setKept] = useState<string[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  return (
    <form
      dir={dir}
      style={{ padding: 20 }}
      onSubmit={(event) => event.preventDefault()}
      onChange={(event) => {
        const { name } = event.target as HTMLInputElement;
        const said = `${name}=${String(new FormData(event.currentTarget).get(name))}`;
        if (name) setHeard((all) => [...all, said]);
      }}
    >
      <ColorPicker
        label="Door"
        name="door"
        swatches={swatches}
        against="#ffffff"
        onValueChange={setValue}
        onValueCommitted={(next) => setKept((all) => [...all, next])}
        {...picker}
      />
      <div style={{ height: 20 }} />
      <ColorField label="Sign" name="sign" swatches={swatches} hint="As on the tin." {...field} />
      <button type="button">After</button>
      <button type="reset">Start again</button>
      <output data-value="">{value}</output>
      <output data-kept="">{kept.join()}</output>
      <output data-heard="">{heard.join()}</output>
      <div style={{ height: 900 }} />
    </form>
  );
}
