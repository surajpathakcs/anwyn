import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { FieldsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "fields") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Fields">
        They fit what you put in them. Write a few lines and watch the text area make room, or take hold of
        &ldquo;Nights&rdquo; and drag it sideways.
      </DocHeader>

      <FieldsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The text area is always as tall as its words, from three lines to twelve, and only then scrolls. With a limit on
        its length, it says how much room is left once there is little of it.
      </p>
      <p className={p}>
        A number can be typed, stepped with the buttons or the arrow keys, or dragged: one step for every 8 px, ten with
        Shift. A held button repeats, faster as it goes. Type it the way your country writes it; it is tidied when you
        press Enter or leave.
      </p>

      <Blueprint slug="fields">A text area making room, and a number taken sideways.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="fields" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { TextArea, NumberField } from "anwyn/fields";
import "anwyn/fields.css";

<TextArea label="Anything we should know?" name="note" count maxLength={300} />
<NumberField label="Guests" name="guests" defaultValue={2} min={1} max={6} />
<NumberField label="A deposit" name="deposit" format={{ style: "currency", currency: "GBP" }} />`}</Code>

      <h2 className={h2}>Props</h2>
      <p className={p}>Both fields:</p>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        <C>TextArea</C>:
      </p>
      <PropsTable
        rows={[
          { name: "minRows", type: "number", default: "3", children: "The fewest lines it stands at." },
          { name: "maxRows", type: "number", default: "12", children: "The most it grows to, then it scrolls." },
          {
            name: "count",
            type: "boolean",
            default: "false",
            children: (
              <>
                With <C>maxLength</C>, shows what is left once under a fifth remains.
              </>
            ),
          },
          {
            name: "labels",
            type: "{ left: (n) => string }",
            default: '"12 left"',
            children: "The words of the count.",
          },
        ]}
      />
      <p className={p}>
        <C>NumberField</C>:
      </p>
      <PropsTable
        rows={[
          {
            name: "value",
            type: "number | null",
            optional: true,
            children: "The number, if you keep it. null is empty.",
          },
          { name: "defaultValue", type: "number | null", default: "null", children: "The number to start with." },
          {
            name: "onValueChange",
            type: "(value: number | null) => void",
            optional: true,
            children: "Called after a step or a drag, and when typing is finished.",
          },
          { name: "min", type: "number", optional: true, children: "The smallest number." },
          { name: "max", type: "number", optional: true, children: "The largest." },
          { name: "step", type: "number", default: "1", children: "How much one step is." },
          { name: "format", type: "Intl.NumberFormatOptions", optional: true, children: "How it is written." },
          { name: "locale", type: "string", default: "the page's lang", children: 'Whose way, else "en-GB".' },
          {
            name: "labels",
            type: "{ less, more, required? }",
            default: '"Less", "More"',
            children: 'Names of the buttons, and the message when empty. "Please fill in this field."',
          },
        ]}
      />
      <p className={p}>
        All other props go to the real <C>textarea</C> or <C>input</C>; <C>className</C> and <C>style</C> go to the
        root. A number&apos;s <C>name</C> goes to a hidden input holding the plain number.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-field-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-field-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, hint and count." },
          { name: "--anwyn-field-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What it lies in." },
          { name: "--anwyn-field-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairline." },
          { name: "--anwyn-field-error", light: "#a8452f", dark: "#e08a72", children: "Errors, and no room left." },
          { name: "--anwyn-field-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each has a real label, and its hint or error is read with it. The count is spoken politely at 20, 10 and 0 left.
        A number is a <C>spinbutton</C> that reads as it is written: up and down step it, with Shift by ten, Page Up and
        Page Down by ten, Home and End go to the limits. The mouse wheel never changes it. The two buttons are named;
        they are not tab stops, since the keys do their work, and are at least 44 px wide for a finger.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The text area changes height at once, numbers don&apos;t roll, and nothing else glides.</p>
    </DocPage>
  );
}
