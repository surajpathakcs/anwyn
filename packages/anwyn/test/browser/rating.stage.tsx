import { StrictMode, useState, type CSSProperties, type FormEvent, type ReactElement } from "react";
import { Form, FormButton } from "../../dist/form.js";
import { Rating } from "../../dist/rating.js";

interface StageProps {
  /** Our form, or a plain one. */
  ours?: boolean;
  half?: boolean;
  max?: number;
  required?: boolean;
  disabled?: boolean;
  defaultValue?: number;
  /** The app keeps the value to itself, and won't let it change. */
  stubborn?: boolean;
  dir?: "ltr" | "rtl";
  style?: CSSProperties;
}

const words = ["Poor", "Fair", "Good", "Lovely", "Wonderful"];

/** Two ratings in a form, with what the app and the form were told. */
export function Stage({
  ours,
  half,
  max,
  required,
  disabled,
  defaultValue,
  stubborn,
  dir,
  style,
}: StageProps): ReactElement {
  const [told, setTold] = useState<(number | null)[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const listen = (event: FormEvent<HTMLFormElement>): void => {
    const held = new FormData(event.currentTarget).getAll("stay").join();
    setHeard((all) => [...all, held]);
  };
  const send = (data: FormData): void =>
    setSent((all) => [...all, new URLSearchParams([...data] as string[][]).toString()]);
  const fields = (
    <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0 }}>
      <Rating
        label="Your stay"
        name="stay"
        words={words}
        half={half}
        max={max}
        required={required}
        defaultValue={defaultValue}
        value={stubborn ? 3 : undefined}
        onValueChange={(value) => setTold((all) => [...all, value])}
      />
      <Rating label="Breakfast" name="breakfast" defaultValue={2} />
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
        <Rating readOnly label="Harbour House" value={4.3} />
        <output data-told="">{JSON.stringify(told)}</output>
        <output data-heard="">{JSON.stringify(heard)}</output>
        <output data-sent="">{JSON.stringify(sent)}</output>
      </div>
    </StrictMode>
  );
}
