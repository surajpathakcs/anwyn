import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BreakfastDemo, EveningDemo, PackingDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "choice") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Switch, checkbox, cards">
        Three ways to choose, over the browser&apos;s own inputs. Drag a switch half way and change your mind.
      </DocHeader>

      <EveningDemo />
      <PackingDemo />
      <BreakfastDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The switch&apos;s thumb stretches as it travels, and the ground fills outward from it. The box draws its tick,
        and a dash bends into one. Among the cards, one frame glides to your choice and takes the dot with it.
      </p>

      <Blueprint slug="choice">A thumb half way across.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="choice" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Checkbox, RadioCards, Switch } from "anwyn/choice";
import "anwyn/choice.css";

<Switch label="Porch light" defaultChecked />
<Checkbox label="Head torch" name="torch" />
<RadioCards
  label="Breakfast"
  name="breakfast"
  options={[
    { value: "porridge", label: "Porridge" },
    { value: "kippers", label: "Kippers", detail: "From 8:00" },
  ]}
/>`}</Code>

      <h2 className={h2}>Switch and Checkbox</h2>
      <PropsTable
        rows={[
          { name: "label", type: "ReactNode", children: "What it turns on or ticks." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          { name: "indeterminate", type: "boolean", default: "false", children: "Checkbox only: shows a dash." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        <C>className</C> and <C>style</C> go to the root; <C>ref</C> and everything else go to the input.
      </p>

      <h2 className={h2}>RadioCards</h2>
      <PropsTable
        rows={[
          {
            name: "options",
            type: "{ value, label, hint?, detail?, icon?, disabled? }[]",
            children: "The cards, in order.",
          },
          { name: "label", type: "ReactNode", children: "The question above them." },
          { name: "value", type: "string", optional: true, children: "The choice, if you keep track of it." },
          { name: "defaultValue", type: "string", optional: true, children: "The choice to start with." },
          { name: "onValueChange", type: "(value: string) => void", optional: true, children: "Called on choosing." },
          { name: "name", type: "string", optional: true, children: "The name a form sends it under." },
          { name: "columns", type: "number", default: "as fit", children: "Cards in a row." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-choice-colour", light: "#262421", dark: "#eae7df", children: "Words and what is on." },
          { name: "--anwyn-choice-ink", light: "#fbfaf6", dark: "#1b1a17", children: "The tick and the thumb." },
          { name: "--anwyn-choice-quiet", light: "#6a665e", dark: "#a19d94", children: "Hints." },
          { name: "--anwyn-choice-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What is off." },
          { name: "--anwyn-choice-error", light: "#a8452f", dark: "#e08a72", children: "An invalid field." },
          { name: "--anwyn-choice-radius", light: "1em", dark: "1em", children: "The cards' corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        They are real inputs, so Space, the arrow keys, forms and screen readers work as they always do, with or without
        script. Set <C>aria-invalid</C> to mark one as wrong.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Everything changes at once.</p>
    </DocPage>
  );
}
