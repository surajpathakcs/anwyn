import { useState, type ReactNode } from "react";
import { Form, FormButton } from "../../dist/form.js";
import { TimePicker } from "../../dist/time-picker.js";

const sent = (form: HTMLFormElement): string => [...new FormData(form)].map(([, value]) => String(value)).join("|");

/** A plain form, ours, one that writes am and pm, and one in a fieldset that's off. */
export function Stage({ dir }: { dir?: "rtl" }): ReactNode {
  const [plain, setPlain] = useState("none");
  const [ours, setOurs] = useState("none");
  const [early, setEarly] = useState("none");
  return (
    <div dir={dir} style={{ display: "grid", gap: 16 }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPlain(sent(event.currentTarget));
        }}
      >
        <TimePicker label="Supper" name="supper" required min="18:00" max="21:00" />
        <button type="submit">Send</button>
        <button type="reset">Clear</button>
        <output data-testid="plain">{plain}</output>
      </form>
      <Form
        onSubmit={(data) => {
          const at = String(data.get("arrival"));
          if (at === "10:00") return { arrival: "The rooms aren't ready by then" };
          setOurs(at);
        }}
      >
        <TimePicker label="Arrival" name="arrival" required step={30} hint="Any time after ten" />
        <FormButton>Book</FormButton>
        <output data-testid="ours">{ours}</output>
      </Form>
      <TimePicker label="Breakfast" defaultValue="08:30" min="07:00" max="13:30" locale="en-US" />
      <TimePicker label="Tea" defaultValue="14:32" locale="en-GB" />
      <form
        data-testid="early"
        onSubmit={(event) => {
          event.preventDefault();
          setEarly(sent(event.currentTarget));
        }}
      >
        <TimePicker label="Early" name="early" defaultValue="06:00" />
        <output data-testid="earlier">{early}</output>
      </form>
      <div style={{ height: 1200 }} />
      <fieldset disabled>
        <TimePicker label="Closed" name="closed" defaultValue="12:00" />
      </fieldset>
    </div>
  );
}
