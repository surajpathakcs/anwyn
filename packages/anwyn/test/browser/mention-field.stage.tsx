import { StrictMode, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "../../dist/dialog.js";
import { Form, FormButton } from "../../dist/form.js";
import { MentionField, type MentionOption } from "../../dist/mention-field.js";

const PEOPLE: MentionOption[] = [
  { id: "p1", name: "Ailsa Munro", detail: "Room 2" },
  { id: "p2", name: "Elif Aydın", detail: "Room 5" },
  { id: "p3", name: "Tomás Vaz", detail: "Room 1" },
  { id: "p4", name: "Una Vaz", detail: "Room 1" },
  { id: "p5", name: "Wei Tan", detail: "The loft" },
  { id: "p6", name: "Yusuf Avcı", detail: "Room 4" },
  { id: "p7", name: "AVAVA Toffee-fi", detail: "Room 7" },
];
const ROOMS: MentionOption[] = [
  { id: "r1", name: "The loft" },
  { id: "r2", name: "Room 2" },
];

interface StageProps {
  dir?: "rtl";
  start?: string;
  /** A plain form instead of ours. */
  plain?: boolean;
  /** In a dialog, open from the start. */
  dialog?: boolean;
  /** The app holds the value, and never takes one with an x in it. */
  strict?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** People come from a search. "V" takes longest, "W" fails the first time, and "U" is never answered. */
  slow?: boolean;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  /** Another one beneath it. */
  pair?: boolean;
}

let failures = 0;
function search(query: string, signal: AbortSignal): Promise<MentionOption[]> {
  return new Promise((resolve, reject) => {
    if (query.startsWith("U")) return;
    const wait = query === "V" ? 2000 : query === "" ? 600 : 200;
    signal.addEventListener("abort", () => (document.body.dataset.dropped = query));
    setTimeout(() => {
      if (query.startsWith("W") && failures++ === 0) reject(new Error("no line"));
      else resolve(PEOPLE.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())));
    }, wait);
  });
}

/** A note to the kitchen, and beneath it what the form was told and what it sent. */
export function Stage({
  dir,
  start = "",
  plain,
  dialog,
  strict,
  disabled,
  slow,
  pair,
  ...rest
}: StageProps): ReactNode {
  const [value, setValue] = useState(start);
  const [heard, setHeard] = useState("");
  const [sent, setSent] = useState("");
  const [isOpen, setOpen] = useState(true);
  const read = (data: FormData): string => JSON.stringify(data.getAll("note"));
  const held = {
    value,
    onValueChange: (next: string) => {
      if (!next.includes("x")) setValue(next);
    },
  };
  const fields = (
    <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <MentionField
        label="Note to the kitchen"
        name="note"
        hint="Before ten, please"
        triggers={{ "@": slow ? search : PEOPLE, "#": ROOMS }}
        {...(strict ? held : { defaultValue: start })}
        {...rest}
      />
      {pair ? <MentionField label="Note to self" name="self" triggers={{ "@": PEOPLE }} /> : null}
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
          <Dialog open={isOpen} onClose={() => setOpen(false)} title="Kitchen">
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
