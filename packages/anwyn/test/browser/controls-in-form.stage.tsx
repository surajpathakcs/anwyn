import { useState, type FormEvent, type ReactNode } from "react";
import { RadioCards, Switch } from "../../dist/choice.js";
import { Combobox, MultiCombobox } from "../../dist/combobox.js";
import { DatePicker, DateRangePicker } from "../../dist/date-picker.js";
import { NumberField } from "../../dist/fields.js";
import { Form, FormButton } from "../../dist/form.js";
import { CodeInput } from "../../dist/input.js";
import { Select } from "../../dist/select.js";
import { Signature } from "../../dist/signature.js";
import { RangeSlider, Slider } from "../../dist/slider.js";
import { Upload } from "../../dist/upload.js";

const rooms = ["Loft", "Garden", "Seaward"].map((label) => ({ value: label.toLowerCase(), label }));
const kit = ["Map", "Cot", "Flask"].map((label) => ({ value: label.toLowerCase(), label }));

interface StageProps {
  /** A plain form instead of ours. */
  plain?: boolean;
  required?: boolean;
  remember?: string;
  /** Which fields the server refuses the first time. */
  refuse?: string[];
}

/** Every control that has a `name`, and a list of what the form was told and held at the time. */
export function Stage({ plain, required, remember, refuse = [] }: StageProps): ReactNode {
  const [heard, setHeard] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const listen = (event: FormEvent<HTMLFormElement>): void => {
    const { name } = event.target as HTMLInputElement;
    if (!name) return;
    const held = new FormData(event.currentTarget)
      .getAll(name)
      .map((value) => (value instanceof File ? value.name : value.slice(0, 10)));
    setHeard((all) => [...all, `${name}=${held.join()}`]);
  };
  const fields = (
    <>
      <Select label="Room" name="room" required={required} options={rooms} />
      <Combobox label="Trail" name="trail" required={required} options={rooms} />
      <MultiCombobox label="Kit" name="kit" required={required} options={kit} />
      <DatePicker label="Sailing" name="ferry" required={required} locale="en-GB" defaultMonth="2027-01" />
      <DateRangePicker label="Stay" name="stay" required={required} locale="en-GB" defaultMonth="2027-01" />
      <NumberField label="Guests" name="guests" required={required} min={0} />
      <Slider label="Warmth" name="warmth" />
      <RangeSlider label="Price" name="price" />
      <Switch label="Breakfast" name="breakfast" />
      <RadioCards label="Board" name="board" required={required} options={rooms} />
      <CodeInput label="Code" name="code" length={4} required={required} />
      <Signature label="Guest" name="signature" required={required} />
      <Upload label="Papers" name="papers" onUpload={() => Promise.resolve()} />
    </>
  );
  return (
    <div style={{ padding: 40 }}>
      {plain ? (
        <form onChange={listen} onSubmit={(event) => event.preventDefault()}>
          {fields}
          <button>Send</button>
          <button type="reset">Start again</button>
        </form>
      ) : (
        <Form
          remember={remember}
          onChange={listen}
          onSubmit={(data) => {
            setSent((all) => [...all, [...data.keys()].join()]);
            if (sent.length === 0) return Object.fromEntries(refuse.map((name) => [name, `Wrong ${name}`]));
          }}
        >
          {fields}
          <FormButton>Send</FormButton>
        </Form>
      )}
      <output data-heard="">{JSON.stringify(heard)}</output>
      <output data-sent="">{sent.length}</output>
    </div>
  );
}
