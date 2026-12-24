import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { MaskedFieldDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "masked-field") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Masked field">
        The shape of what&apos;s wanted is there to be filled in, and you can still type, paste and correct as in any
        field. Paste <C>12 34 56</C> as the sort code, then take a digit out of the middle.
      </DocHeader>

      <MaskedFieldDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        You type the digits and letters; the dashes are written for you. What is still to come stands faintly after what
        you&apos;ve typed. Type a dash yourself if you like, or paste the whole thing with spaces: it comes out the
        same.
      </p>
      <p className={p}>
        The caret keeps its place among the characters you typed, wherever you add, erase, cut, paste or undo. Erasing
        goes past a dash to the character before it. If what follows can&apos;t close the gap, as when you take the{" "}
        <C>B</C> out of <C>AB-1234</C>, its place stays open until you fill it.
      </p>
      <p className={p}>
        A character that doesn&apos;t fit isn&apos;t taken, and the field gives a small nudge to say so. A full field
        takes no more; it never pushes the last one out. What you paste is taken whole or not at all, since a part of it
        might pass for something else: <C>12/2027</C> cut short would be December 2020.
      </p>

      <Blueprint slug="masked-field">Only what was typed is kept. The rest of the mask is written around it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="masked-field" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { MaskedField } from "anwyn/masked-field";
import "anwyn/masked-field.css";

<MaskedField label="Sort code" name="sort" mask="99-99-99" hint="Six digits" />`}</Code>
      <p className={p}>
        In a mask, <C>9</C> is a digit, <C>a</C> a letter and <C>*</C> either one. Anything else is itself, and so is
        whatever follows a backslash. To show other words than the mask&apos;s own zeros, draw the guide yourself:
      </p>
      <Code>{`<MaskedField label="Expiry date" mask="99/99" guide="MM/YY" autoComplete="cc-exp" />`}</Code>
      <p className={p}>
        With <C>pad</C>, <C>1/</C> becomes <C>01/</C>. To take what the mask has no room for, such as a year of four
        digits, <C>read</C> rewrites what&apos;s pasted or filled in:
      </p>
      <Code>{`<MaskedField
  label="Expiry date"
  mask="99/99"
  guide="MM/YY"
  pad
  read={(text) => text.replace(/(\\d)\\D*20(\\d\\d)\\s*$/, "$1/$2")}
/>`}</Code>
      <p className={p}>
        A mask may begin with digits of its own, as in <C>+44 9999 999999</C>. They&apos;re recognised in what you
        paste, with or without the plus.
      </p>
      <p className={p}>A mask can depend on what has been typed, such as a card number&apos;s:</p>
      <Code>{`<MaskedField
  label="Card number"
  mask={(plain) => (/^3[47]/.test(plain) ? "9999 999999 99999" : "9999 9999 9999 9999")}
  autoComplete="cc-number"
/>`}</Code>
      <p className={p}>Keep the value yourself to change it on the way, here to capitals:</p>
      <Code>{`<MaskedField
  label="Booking reference"
  mask="aa-9999"
  value={reference}
  onValueChange={(plain) => setReference(plain.toUpperCase())}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          {
            name: "mask",
            type: "string | ((plain) => string)",
            children: "The shape, or a function that gives it for what's typed so far.",
          },
          { name: "value", type: "string", optional: true, children: "What was typed, if you keep it. No dashes." },
          { name: "defaultValue", type: "string", default: '""', children: "What to start with." },
          {
            name: "onValueChange",
            type: "(plain, { shown, complete }) => void",
            optional: true,
            children: "Called when what's typed changes. complete is true once every place is filled.",
          },
          {
            name: "guide",
            type: "boolean | string",
            default: "true",
            children: 'Shows what is still to come. A string is drawn in the mask\'s place, such as "MM/YY".',
          },
          {
            name: "pad",
            type: "boolean",
            default: "false",
            children: "Puts zeros before a short group when its separator is typed or pasted.",
          },
          {
            name: "read",
            type: "(text) => string",
            optional: true,
            children: "Rewrites a value that arrives whole, before it meets the mask.",
          },
          {
            name: "submit",
            type: '"plain" | "shown"',
            default: '"plain"',
            children: "Whether a form is sent only what was typed, or the text as shown.",
          },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath. Say what's wanted." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          { name: "type", type: '"text" | "tel" | "search"', default: '"text"', children: "The kind of input." },
          {
            name: "labels",
            type: "Partial<MaskedFieldLabels>",
            optional: true,
            children: (
              <>
                <C>required</C>, <C>incomplete</C> and <C>refused(text)</C>: what it says when it&apos;s empty, when
                it&apos;s unfinished, and when something isn&apos;t taken.
              </>
            ),
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the real <C>input</C>; <C>className</C> and <C>style</C> go to the root. The <C>name</C>{" "}
        goes to a hidden field that holds the value. A field that&apos;s half filled in is invalid, so a form isn&apos;t
        sent with it. Our <C>Form</C> doesn&apos;t remember one whose <C>autoComplete</C> says it&apos;s a secret, such
        as <C>cc-number</C>, <C>one-time-code</C> or <C>off</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-masked-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-masked-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, hint and guide." },
          { name: "--anwyn-masked-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What it lies in." },
          { name: "--anwyn-masked-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairline." },
          { name: "--anwyn-masked-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-masked-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s an ordinary text field with a real label, and every key does what it does in one. The guide is only
        drawn, and hidden from screen readers: write what&apos;s wanted in the hint, which is read with the field. A
        character that isn&apos;t taken is spoken politely. A mask of digits alone brings up a phone&apos;s number keys,
        unless you set <C>inputMode</C>. The code runs from left to right on a page that doesn&apos;t.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The nudge becomes a short dimming, and the label and outline change at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Undo works with the keyboard, a run of typing at a time. The browser&apos;s own menu may show it as unavailable,
        because the text is written for you.
      </p>
    </DocPage>
  );
}
