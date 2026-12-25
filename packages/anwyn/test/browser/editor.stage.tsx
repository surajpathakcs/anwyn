import { StrictMode, startTransition, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "../../dist/dialog.js";
import { Editor, type EditorProps } from "../../dist/editor.js";

interface StageProps extends Pick<
  EditorProps,
  "tools" | "maxLength" | "allow" | "readOnly" | "required" | "placeholder"
> {
  dir?: "rtl";
  start?: string;
  /** The app holds the text. "plain" does no more, "strict" never takes an x, "loud" makes every a an A, and "good" every bad good. */
  app?: "plain" | "strict" | "loud" | "good";
  /** It takes it so much later (ms), or as something that isn't urgent. */
  late?: number | "transition";
  dialog?: boolean;
  disabled?: boolean;
  /** Much above and beneath it. */
  long?: boolean;
}

/** A letter to guests, and beneath it what the app and the form were told. */
export function Stage({ dir, start = "", app, late, dialog, disabled, long, ...rest }: StageProps): ReactNode {
  const [value, setValue] = useState(start);
  const [heard, setHeard] = useState("");
  const [sent, setSent] = useState("");
  const [isOpen, setOpen] = useState(true);
  const send = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setSent(JSON.stringify(new FormData(event.currentTarget).getAll("letter")));
  };
  const take = (html: string): void => {
    setHeard(html);
    if (app === "strict" && html.includes("x")) return;
    const next =
      app === "loud" ? html.replace(/a(?![^<]*>)/g, "A") : app === "good" ? html.replace(/bad/g, "good") : html;
    if (late === "transition") startTransition(() => setValue(next));
    else if (late === undefined) setValue(next);
    else setTimeout(() => setValue(next), late);
  };
  const form = (
    <form onSubmit={send}>
      <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        <Editor
          label="Letter to our guests"
          name="letter"
          hint="They read it a week before"
          {...(app ? { value } : { defaultValue: start })}
          onValueChange={take}
          {...rest}
        />
      </fieldset>
      <button>Send</button>
      <button type="reset">Start again</button>
      <button type="button" onClick={() => setValue((now) => `<p>Intro</p>${now}`)}>
        Put above
      </button>
    </form>
  );
  return (
    <StrictMode>
      <div dir={dir}>
        {long ? <div style={{ height: 700 }} /> : null}
        {dialog ? (
          <Dialog open={isOpen} onClose={() => setOpen(false)} title="Letter">
            {form}
          </Dialog>
        ) : (
          form
        )}
        <output id="heard">{heard}</output>
        <output id="sent">{sent}</output>
        {long ? <div style={{ height: 1400 }} /> : null}
      </div>
    </StrictMode>
  );
}
