import type { ReactNode } from "react";
import { NumberField, TextArea } from "../../dist/fields.js";

export function Stage(): ReactNode {
  return (
    <form style={{ display: "grid", gap: 16 }} onSubmit={(event) => event.preventDefault()}>
      <TextArea label="Anything we should know?" name="note" maxRows={6} count maxLength={400} />
      <NumberField label="Guests" name="guests" defaultValue={2} min={1} max={6} />
      <NumberField label="Nights" name="nights" defaultValue={3} />
    </form>
  );
}
