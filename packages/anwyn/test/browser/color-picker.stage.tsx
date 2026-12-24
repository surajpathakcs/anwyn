import { useState, type ReactNode } from "react";
import { ColorField, ColorPicker, type ColorPickerProps } from "../../dist/color-picker.js";
import { Form, FormButton } from "../../dist/form.js";

interface StageProps {
  picker?: Partial<ColorPickerProps>;
  field?: Partial<ColorPickerProps>;
  dir?: "ltr" | "rtl";
  /** Our own form instead, that wants a dark colour. */
  strict?: boolean;
}

const swatches = [{ color: "#7a5a7e", label: "Heather" }, { color: "#4c6a4e", label: "Moss" }, "#48596a"];

/** Says what is wrong above the button, so the button moves when that goes. */
function Strict(): ReactNode {
  const [sent, setSent] = useState("");
  return (
    <Form
      onSubmit={(data) => {
        setSent(String(data.get("sign")));
      }}
      check={(data) => ({ sign: data.get("sign") === "#ffffff" ? "Too light to read at dusk." : undefined })}
    >
      <ColorField label="Sign" name="sign" defaultValue="#ffffff" />
      <FormButton>Save</FormButton>
      <output data-value="">{sent}</output>
    </Form>
  );
}

/** A picker and a field in a form, with what they said beneath. */
export function Stage({ picker, field, dir, strict }: StageProps): ReactNode {
  const [value, setValue] = useState("");
  const [kept, setKept] = useState<string[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  if (strict) return <Strict />;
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
      <div style={{ display: "grid" }}>
        <ColorPicker
          label="Door"
          name="door"
          swatches={swatches}
          against="#ffffff"
          onValueChange={setValue}
          onValueCommitted={(next) => setKept((all) => [...all, next])}
          {...picker}
        />
      </div>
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
