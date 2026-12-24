import { StrictMode, useState, type ReactNode } from "react";
import { Form, FormButton } from "../../dist/form.js";
import { PhoneField } from "../../dist/phone-field.js";

export function Stage({ dir }: { dir?: "rtl" }): ReactNode {
  const [sent, setSent] = useState("");
  return (
    <StrictMode>
      <div dir={dir}>
        <Form onSubmit={(data) => setSent(JSON.stringify([...data]))}>
          <PhoneField
            label="Your phone number"
            name="phone"
            country="GB"
            favourites={["GB", "NO"]}
            hint="We only ring on the day"
            required
          />
          <FormButton>Send</FormButton>
        </Form>
        <output>{sent}</output>
      </div>
    </StrictMode>
  );
}
