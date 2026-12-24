import { StrictMode, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "../../dist/dialog.js";
import { Form, FormButton } from "../../dist/form.js";
import { TagField } from "../../dist/tag-field.js";

const FRIENDS = ["Ailsa", "Elif", "Fiona", "Jonas", "Rory", "Saoirse", "Tomás", "Una", "Wei", "Yusuf"];

interface StageProps {
  dir?: "rtl";
  start?: string[];
  /** A plain form instead of ours. */
  plain?: boolean;
  /** In a dialog, open from the start. */
  dialog?: boolean;
  /** The app holds the value, and never takes a tag with an x in it. */
  strict?: boolean;
  disabled?: boolean;
  required?: boolean;
  duplicates?: boolean;
  suggest?: boolean;
  max?: number;
}

/** Who's coming to supper, and beneath it what the form was told and what it sent. */
export function Stage({ dir, start = [], plain, dialog, strict, disabled, suggest, ...rest }: StageProps): ReactNode {
  const [value, setValue] = useState<readonly string[]>(start);
  const [heard, setHeard] = useState("");
  const [sent, setSent] = useState("");
  const [isOpen, setOpen] = useState(true);
  const read = (data: FormData): string => JSON.stringify(data.getAll("who"));
  const held = {
    value,
    onValueChange: (next: string[]) => {
      if (!next.some((tag) => tag.includes("x"))) setValue(next);
    },
  };
  const fields = (
    <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <TagField
        label="Who's coming"
        name="who"
        hint="To supper on Friday"
        placeholder="A name"
        check={(tag) => (tag.includes("?") ? { error: `${tag} is no name.` } : tag)}
        suggestions={suggest ? FRIENDS : undefined}
        {...(strict ? held : { defaultValue: start })}
        {...rest}
      />
    </fieldset>
  );
  const listen = (event: FormEvent<HTMLFormElement>): void => {
    const { name } = event.target as HTMLInputElement;
    if (name) setHeard(read(new FormData(event.currentTarget)));
  };
  const form = plain ? (
    <form
      onChange={listen}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(read(new FormData(event.currentTarget)));
      }}
    >
      {fields}
      <button>Send</button>
      <button type="reset">Start again</button>
    </form>
  ) : (
    <Form onChange={listen} onSubmit={(data) => setSent(read(data))}>
      {fields}
      <FormButton>Send</FormButton>
    </Form>
  );
  return (
    <StrictMode>
      <div dir={dir}>
        {dialog ? (
          <Dialog open={isOpen} onClose={() => setOpen(false)} title="Supper">
            {form}
          </Dialog>
        ) : (
          form
        )}
        <output id="heard">{heard}</output>
        <output id="sent">{sent}</output>
      </div>
    </StrictMode>
  );
}
