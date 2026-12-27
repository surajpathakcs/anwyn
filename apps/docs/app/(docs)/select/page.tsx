import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PhotoCredits,
  PropsTable,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { FerryDemo, RoomDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "select") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Select">
        The list opens with your choice exactly where it was, and the rest around it. Click twice, or press, slide to
        another room and let go.
      </DocHeader>

      <RoomDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The chosen row lies over the button, word on word, and the list uncovers itself from there. Near the edge of the
        window it moves just enough to fit. A list taller than the window scrolls instead, so the row stays put.
      </p>
      <p className={p}>
        The row you choose blinks once before the list closes. If the page scrolls or the window changes size, the list
        closes and your choice stays as it was.
      </p>

      <Blueprint slug="select">Open on the third of five rows.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="select" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Select } from "anwyn/select";
import "anwyn/select.css";

<Select
  label="Room"
  name="room"
  defaultValue="garden"
  options={[
    { value: "loft", label: "The Loft", detail: "£96" },
    { value: "stable", label: "The Stable", detail: "Taken", disabled: true },
    { value: "garden", label: "The Garden Room", detail: "£124" },
  ]}
/>`}</Code>

      <h3 className={h3}>Groups</h3>
      <p className={p}>
        Neighbours with the same <C>group</C> share a heading. In a long list, type the start of a row to go to it.
      </p>
      <Code>{`{ value: "armadale-0740", label: "07:40", group: "Mallaig to Armadale" }`}</Code>
      <FerryDemo />

      <h3 className={h3}>In a form</h3>
      <p className={p}>
        With a <C>name</C>, the form sends the chosen value and can reset it. With <C>required</C> as well, the form
        won&apos;t be sent while nothing is chosen: the select turns red and takes the focus.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "options",
            type: "{ value, label, detail?, icon?, group?, disabled? }[]",
            children: "The rows, in order.",
          },
          { name: "label", type: "string", children: "Its name. Screen readers always say it." },
          {
            name: "showLabel",
            type: "boolean",
            default: "false",
            children: "Puts the label above it, as the other fields in a form do.",
          },
          { name: "defaultValue", type: "string", optional: true, children: "The option to start with." },
          {
            name: "value",
            type: "string",
            optional: true,
            children: "The chosen option's value, if you keep track of it yourself. An empty string is none.",
          },
          {
            name: "onValueChange",
            type: "(value: string) => void",
            optional: true,
            children: "Called when an option is chosen.",
          },
          { name: "placeholder", type: "string", default: '"Choose"', children: "Shown while nothing is chosen." },
          { name: "name", type: "string", optional: true, children: "The field's name in a form." },
          {
            name: "required",
            type: "boolean",
            default: "false",
            children: "The form can't be sent until something is chosen. Needs a name.",
          },
          { name: "disabled", type: "boolean", default: "false", children: "Can't be opened, and isn't sent." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the button, and so do className and ref.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>Set these on the button. The list takes them, and the font, from there.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-select-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-select-quiet", light: "#6a665e", dark: "#a19d94", children: "Details and headings." },
          {
            name: "--anwyn-select-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "The button, and the highlight in the list.",
          },
          { name: "--anwyn-select-paper", light: "#fdfcfa", dark: "#2a2926", children: "The list." },
          { name: "--anwyn-select-error", light: "#a8452f", dark: "#e08a72", children: "Required, but not chosen." },
          { name: "--anwyn-select-radius", light: "0.875em", dark: "0.875em", children: "Corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It follows the standard pattern for a select. Enter, Space and the up and down arrows open it. Arrows, Home,
        End, Page Up and Page Down move, skipping what can&apos;t be chosen. Enter, Space and Tab choose, and Escape
        closes without choosing. Typing finds a row, also while it&apos;s closed, and the same letter again goes on to
        the next. The focus never leaves the button.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The list opens and closes at once, and nothing blinks.</p>
      <PhotoCredits files={["p1018.jpg", "p10.jpg", "p28.jpg", "p15.jpg", "p1015.jpg"]} />
    </DocPage>
  );
}
