import { StrictMode, useState, type CSSProperties, type FormEvent, type ReactElement } from "react";
import { Form, FormButton } from "../../dist/form.js";
import { Toggle, ToggleGroup } from "../../dist/toggle-group.js";

interface StageProps {
  /** Our form, or a plain one. */
  ours?: boolean;
  required?: boolean;
  disabled?: boolean;
  spans?: string[];
  start?: string;
  styles?: string[];
  on?: string[];
  /** For both groups. Without, they have a name alone. */
  hint?: string;
  error?: string | null;
  /** The app keeps the values to itself, and won't let them change. */
  stubborn?: boolean;
  fill?: boolean;
  dir?: "ltr" | "rtl";
  style?: CSSProperties;
}

const days = ["Day", "Week", "Month"];
const others = ["Morning", "The afternoon", "Evening"];
const marks = ["Bold", "Italic", "Underline", "Strike"];

/** Both kinds in a form, with what the app and the form were told. */
export function Stage({
  ours,
  required,
  disabled,
  spans = days,
  start = "Week",
  styles = marks,
  on,
  hint,
  error,
  stubborn,
  fill,
  dir,
  style,
}: StageProps): ReactElement {
  const [told, setTold] = useState<string[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [swapped, setSwapped] = useState(false);
  const tell = (value: string | string[]): void => setTold((all) => [...all, String(value)]);
  const text = (data: FormData): string => new URLSearchParams([...data] as string[][]).toString();
  const listen = (event: FormEvent<HTMLFormElement>): void => {
    const held = text(new FormData(event.currentTarget));
    setHeard((all) => [...all, held]);
  };
  const send = (data: FormData): void => setSent((all) => [...all, text(data)]);
  const fields = (
    <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <ToggleGroup
        label="Show"
        name="show"
        fill={fill}
        hint={hint}
        error={error}
        required={required}
        options={(swapped ? others : spans).map((label) => ({ value: label, label }))}
        defaultValue={start}
        value={stubborn ? "Week" : swapped ? others[1] : undefined}
        onValueChange={tell}
      />
      <ToggleGroup
        multiple
        label="Style"
        name="style"
        required={required}
        hint={hint}
        options={styles.map((label) => ({
          value: label,
          name: label,
          label: styles === marks ? label[0] : label,
          disabled: label === "Underline",
        }))}
        defaultValue={on}
        value={stubborn ? ["Bold"] : undefined}
        onValueChange={tell}
      />
    </fieldset>
  );
  return (
    <StrictMode>
      <div dir={dir} style={{ padding: 40, ...style }}>
        {ours ? (
          <Form onChange={listen} onSubmit={send}>
            {fields}
            <FormButton>Send</FormButton>
          </Form>
        ) : (
          <form
            onChange={listen}
            onSubmit={(event) => {
              event.preventDefault();
              send(new FormData(event.currentTarget));
            }}
          >
            {fields}
            <button>Send</button>
            <button type="reset">Start again</button>
          </form>
        )}
        <Toggle>Quiet hours</Toggle>
        <button type="button" onClick={() => setSwapped(true)}>
          Other options
        </button>
        <output data-told="">{JSON.stringify(told)}</output>
        <output data-heard="">{JSON.stringify(heard)}</output>
        <output data-sent="">{JSON.stringify(sent)}</output>
      </div>
    </StrictMode>
  );
}
