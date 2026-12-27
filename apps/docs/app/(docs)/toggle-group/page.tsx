import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BoardDemo, MonthsDemo, QuietDemo, ToggleDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "toggle-group") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Toggle group">
        The mark slides to what you chose, and you can take hold of it and slide it yourself. Where several can be on,
        neighbours join into one.
      </DocHeader>

      <ToggleDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        With one to choose, the side of the mark that leads is quicker than the side that follows, so it stretches on
        its way. The words change ink exactly where it covers them.
      </p>
      <p className={p}>
        With <C>multiple</C>, an option that is turned on opens out of the neighbour that was on already, and they
        become one shape. With none beside it, it opens from its middle.
      </p>

      <Blueprint slug="toggle-group">Above, one mark on its way. Below, a neighbour joining.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="toggle-group" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { ToggleGroup } from "anwyn/toggle-group";
import "anwyn/toggle-group.css";

<ToggleGroup
  label="Arrivals by"
  defaultValue="week"
  options={[
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
  ]}
/>`}</Code>

      <h3 className={h3}>Several at once</h3>
      <p className={p}>
        An option whose label is only an icon needs a <C>name</C>, for screen readers.
      </p>
      <Code>{`const [on, setOn] = useState(["bold"]);

<ToggleGroup
  multiple
  label="Style"
  value={on}
  onValueChange={setOn}
  options={[
    { value: "bold", name: "Bold", label: <Bold /> },
    { value: "italic", name: "Italic", label: <Italic /> },
  ]}
/>`}</Code>

      <h3 className={h3}>More than there is room for</h3>
      <p className={p}>
        It scrolls sideways, fades where there is more, and brings the chosen one to the middle. The wheel scrolls it
        too, and with <C>multiple</C> so does dragging it. <C>fill</C> takes the whole width, shared equally while there
        is enough.
      </p>
      <MonthsDemo />

      <h3 className={h3}>In a form</h3>
      <p className={p}>
        With a <C>name</C> its label is shown above, as our other fields show theirs, with a <C>hint</C> or an{" "}
        <C>error</C> beneath. <C>showLabel</C> decides it either way.
      </p>
      <Code>{`<ToggleGroup
  name="board"
  label="Board"
  hint="Breakfast is always included."
  required
  options={boards}
/>`}</Code>
      <BoardDemo />

      <h3 className={h3}>One by itself</h3>
      <Code>{`import { Toggle } from "anwyn/toggle-group";

<Toggle defaultPressed onPressedChange={setQuiet}>Quiet hours</Toggle>`}</Code>
      <QuietDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "label",
            type: "string",
            children:
              "What is being chosen. It's shown above when there is a name, and else read by screen readers only.",
          },
          {
            name: "showLabel",
            type: "boolean",
            default: "with a name",
            children: "Shows the label above, or doesn't.",
          },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children:
              "What is wrong. It takes the place of the hint, and is only read out where no label or hint is shown.",
          },
          {
            name: "options",
            type: "{ value, label, name?, disabled? }[]",
            children: "The options, in order. A name is read in place of the label.",
          },
          { name: "multiple", type: "boolean", default: "false", children: "Lets several be on at once." },
          {
            name: "value",
            type: "string | string[]",
            optional: true,
            children: "What is chosen, if you keep track of it yourself. A list with multiple.",
          },
          {
            name: "defaultValue",
            type: "string | string[]",
            default: "none",
            children: "What is chosen to start with.",
          },
          {
            name: "onValueChange",
            type: "(value) => void",
            optional: true,
            children: "Called with the value, or with multiple, every value that is on.",
          },
          { name: "size", type: '"small" | "medium"', default: '"medium"', children: "How large it is." },
          { name: "fill", type: "boolean", default: "false", children: "Takes the whole width, shared equally." },
          { name: "name", type: "string", optional: true, children: "The name a form sends it under." },
          { name: "required", type: "boolean", default: "false", children: "Something must be chosen first." },
          { name: "disabled", type: "boolean", default: "false", children: "None of them can be chosen." },
          {
            name: "labels",
            type: "Partial<ToggleGroupLabels>",
            optional: true,
            children: "What multiple says when a form needs one and none is on, for translating.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h3 className={h3}>Toggle</h3>
      <PropsTable
        rows={[
          { name: "pressed", type: "boolean", optional: true, children: "Whether it's on, if you keep track of it." },
          { name: "defaultPressed", type: "boolean", default: "false", children: "Whether it's on to start with." },
          {
            name: "onPressedChange",
            type: "(pressed: boolean) => void",
            optional: true,
            children: "Called when it's pressed, with what it is now.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        It is a button, and takes everything a button does. A form isn&apos;t sent it: use a checkbox or a switch there.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-toggle-color", light: "#171717", dark: "#ededed", children: "What marks an option." },
          { name: "--anwyn-toggle-ink", light: "#ffffff", dark: "#171717", children: "Words on the mark." },
          { name: "--anwyn-toggle-quiet", light: "#666666", dark: "#a1a1a1", children: "Words off it." },
          { name: "--anwyn-toggle-bed", light: "#171717 at 6.5%", dark: "#ededed at 9%", children: "What it lies in." },
          {
            name: "--anwyn-toggle-edge",
            light: "#171717 at 16%",
            dark: "#ededed at 20%",
            children: "The line around it as a field.",
          },
          { name: "--anwyn-toggle-error", light: "#a8452f", dark: "#e08a72", children: "The edge when it's wrong." },
          { name: "--anwyn-toggle-radius", light: "0.5625em", dark: "0.5625em", children: "The mark's corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        With one to choose they are real radios: the arrow keys choose, and Escape lets go of a slide. They work before
        any script has run, and a form sends them as it sends any radio.
      </p>
      <p className={p}>
        With <C>multiple</C> they are buttons that are pressed or not. Tab stops once, the left and right arrows walk,
        Home and End go to the ends, and Space presses. Given a <C>name</C>, a form is sent every value that is on.
      </p>
      <p className={p}>
        A finger has 44 px to hit. It can slide the mark along where all the options fit; where they don&apos;t, it
        scrolls them.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The mark is where it belongs at once, and nothing opens or stretches.</p>
    </DocPage>
  );
}
