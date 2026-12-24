import { StrictMode, useState, type ReactNode } from "react";
import { Form, FormButton } from "../../dist/form.js";
import { MaskedField } from "../../dist/masked-field.js";

export function Stage({ dir }: { dir?: "rtl" }): ReactNode {
  const [reference, setReference] = useState("");
  const [sent, setSent] = useState("");
  return (
    <StrictMode>
      <div dir={dir}>
        <Form onSubmit={(data) => setSent(JSON.stringify([...data]))}>
          <MaskedField label="Sort code" name="sort" mask="99-99-99" hint="Six digits" required />
          <MaskedField
            label="Booking reference"
            name="reference"
            mask="aa-9999"
            submit="shown"
            value={reference}
            onValueChange={(plain) => setReference(plain.toUpperCase())}
          />
          <FormButton>Send</FormButton>
        </Form>
        <output>{sent}</output>
      </div>
    </StrictMode>
  );
}
