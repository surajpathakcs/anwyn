import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { PriceDemo, StoveDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "slider") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Slider">
        Press anywhere and the nearest thumb travels there. Its number rides above, leaning with your speed, and past
        the end the track gives a little.
      </DocHeader>

      <PriceDemo />

      <Blueprint slug="slider">Two thumbs close together: the numbers make room for each other.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="slider" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { RangeSlider, Slider } from "anwyn/slider";
import "anwyn/slider.css";

<Slider label="The stove" min={10} max={26} step={0.5} marks={[12, 18, 23]} />
<RangeSlider label="A night" min={60} max={220} minGap={10} histogram={spread} />`}</Code>
      <StoveDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "The name, shown and read out." },
          {
            name: "value, defaultValue",
            type: "number | [number, number]",
            optional: true,
            children: "Where it stands. A RangeSlider takes two.",
          },
          { name: "onValueChange", type: "(value) => void", optional: true, children: "Called as it moves." },
          { name: "onValueCommit", type: "(value) => void", optional: true, children: "Called once let go." },
          { name: "min, max, step", type: "number", default: "0, 100, 1", children: "The scale." },
          { name: "format", type: "(value: number) => string", default: "String", children: "How a value is written." },
          {
            name: "marks",
            type: "(number | { value, label? })[]",
            optional: true,
            children: "Places a dragged thumb is drawn to.",
          },
          {
            name: "name",
            type: "string",
            optional: true,
            children: "Its name in a form. A range sends two values under it.",
          },
          {
            name: "minGap",
            type: "number",
            default: "0",
            children: "RangeSlider: the least distance between the two.",
          },
          { name: "histogram", type: "number[]", optional: true, children: "RangeSlider: counts drawn behind." },
          { name: "disabled", type: "boolean", default: "false", children: "Stops it being moved." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-slider-color", light: "#171717", dark: "#ededed", children: "The filled track and pill." },
          { name: "--anwyn-slider-ink", light: "#ffffff", dark: "#171717", children: "Words on the pill." },
          { name: "--anwyn-slider-quiet", light: "#666666", dark: "#a1a1a1", children: "Value and mark labels." },
          { name: "--anwyn-slider-bed", light: "#171717 at 12%", dark: "#ededed at 16%", children: "The empty track." },
          { name: "--anwyn-slider-thumb", light: "#ffffff", dark: "#ededed", children: "The thumb." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each thumb is a real <C>input type=&quot;range&quot;</C>, so the arrows, Page Up, Page Down, Home and End work
        as they do in the browser, and the value is read as <C>format</C> writes it.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The thumb, numbers and track change at once, and nothing leans.</p>
    </DocPage>
  );
}
