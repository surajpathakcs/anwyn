import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BookingDemo, CodeDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "input") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Input">
        The label lies in the field and steps aside when you arrive. Click near one end and watch where the outline
        starts. Then leave the email half written.
      </DocHeader>

      <BookingDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The outline is drawn from the place you touched, or from the middle if you came by keyboard. A mistake gives the
        field one small nudge and unfolds beneath it, in the same place as the hint, so nothing else moves twice.
      </p>
      <p className={p}>
        A good answer gets a tick. A password has an eye that closes, and the caret stays where it was. Near the end of
        a <C>maxLength</C>, a quiet count appears beside the hint.
      </p>

      <Blueprint slug="input">The label on its way up, and the outline on its way round.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="input" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Input } from "anwyn/input";
import "anwyn/input.css";

<Input
  label="Email"
  name="email"
  type="email"
  autoComplete="email"
  error={error}
  valid={isAddress(email)}
/>`}</Code>
      <p className={p}>
        It is a native input, so forms, refs and form libraries work as usual. <C>className</C> and <C>style</C> go to
        the root element. <C>ref</C> and everything else go to the <C>{"<input>"}</C>.
      </p>

      <h3 className={h3}>A code</h3>
      <p className={p}>
        Type it, or copy 482 913 and paste it anywhere in the cells. Click a digit to replace only that one.
      </p>
      <CodeDemo />
      <Code>{`import { CodeInput } from "anwyn/input";

<CodeInput
  label="The code for the front door"
  name="code"
  error={error}
  onValueChange={() => setError(null)}
  onComplete={check}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Input</h3>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath the field." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, and the field gives a nudge when it changes.",
          },
          { name: "valid", type: "boolean", default: "false", children: "Draws a tick at the end." },
          { name: "icon", type: "ReactNode", optional: true, children: "A small picture at the start." },
          {
            name: "labels",
            type: "{ show, hide }",
            default: '"Show password", "Hide password"',
            children: "Names for the button in a password field.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h3 className={h3}>CodeInput</h3>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the code is, above the cells." },
          { name: "length", type: "number", default: "6", children: "How many digits, 1 to 12." },
          { name: "defaultValue", type: "string", optional: true, children: "The digits to start with." },
          {
            name: "value",
            type: "string",
            optional: true,
            children: "The digits so far, if you keep track of them yourself.",
          },
          {
            name: "onValueChange",
            type: "(value: string) => void",
            optional: true,
            children: "Called when the digits change.",
          },
          {
            name: "onComplete",
            type: "(value: string) => void",
            optional: true,
            children: "Called with the whole code when the last digit is in.",
          },
          { name: "error", type: "string | null", optional: true, children: "What is wrong, if anything." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        In both, <C>className</C> and <C>style</C> go to the root element, and all other props to the input.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-input-colour", light: "#262421", dark: "#eae7df", children: "Words and the outline." },
          { name: "--anwyn-input-quiet", light: "#6a665e", dark: "#a19d94", children: "The label and the hint." },
          { name: "--anwyn-input-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The field." },
          { name: "--anwyn-input-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "Its thin edge." },
          { name: "--anwyn-input-error", light: "#a8452f", dark: "#e08a72", children: "A mistake." },
          { name: "--anwyn-input-success", light: "#3f6b4f", dark: "#8fbf9c", children: "The tick." },
          { name: "--anwyn-input-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
        ]}
      />
      <p className={p}>Everything else follows the font size. Keep it at 16px or more: iPhones zoom in on less.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The label is a real label, and the hint or the error is the field&apos;s description. A new error is read out
        politely. The tick is only for the eye, so don&apos;t let it be the only sign that something went well.
      </p>
      <p className={p}>
        The code is one text field to a screen reader, not six. The left and right arrows move between digits, and Home
        and End go to the ends.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The label, the outline and the messages change at once, and nothing nudges.</p>
    </DocPage>
  );
}
