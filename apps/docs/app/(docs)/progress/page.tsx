import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BookingDemo, SendDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "progress") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Progress">
        A bar that glides to each value and never goes back, and steps that hand over to each other. Press Start, and
        then Fail.
      </DocHeader>

      <SendDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Progress often arrives in uneven jumps. The bar follows on a spring that doesn&apos;t overshoot, and the figure
        counts with it. While the value isn&apos;t known, a short piece moves along the track, and it becomes the bar
        when a value arrives.
      </p>
      <p className={p}>
        When the work is done the bar closes and turns into a tick. When it fails, the bar stops where it got to and the
        figure becomes a cross.
      </p>

      <Blueprint slug="progress">A bar partway, and four steps with the second under way.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="progress" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Progress, Steps } from "anwyn/progress";
import "anwyn/progress.css";

<Progress label="Sending photos" value={25} note="3 of 12 photos" />`}</Code>
      <p className={p}>
        Leave <C>value</C> out while you don&apos;t know it, and set <C>status</C> when it ends. A lower value holds the
        bar where it is; 0 starts it over.
      </p>
      <Code>{`<Progress label="Sending photos" />
<Progress label="Sending photos" value={100} status="done" />`}</Code>

      <h3 className={h3}>Steps</h3>
      <p className={p}>
        <C>current</C> is the step you&apos;re on, and the number of steps when all are done. With <C>onStepSelect</C>,
        finished steps can be pressed. A row becomes a column where there is less than 30rem.
      </p>
      <Code>{`<Steps
  steps={[{ id: "dates", label: "Dates" }, { id: "room", label: "Room" }]}
  current={current}
  onStepSelect={setCurrent}
/>`}</Code>
      <BookingDemo />

      <h2 className={h2}>Progress props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What is being done. Shown, and the bar's name." },
          { name: "value", type: "number", optional: true, children: "0 to 100. Left out: not known yet." },
          { name: "status", type: '"busy" | "done" | "failed"', default: '"busy"', children: "How it stands." },
          {
            name: "format",
            type: "(value: number) => string",
            default: "`${value}%`",
            children: "The figure at the end.",
          },
          { name: "note", type: "ReactNode", optional: true, children: "A quieter line beneath." },
          {
            name: "labels",
            type: "{ done?, failed? }",
            default: '"Done", "Failed"',
            children: "What screen readers hear at the end.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h2 className={h2}>Steps props</h2>
      <PropsTable
        rows={[
          { name: "steps", type: "{ id, label, detail? }[]", children: "The steps, in order." },
          { name: "current", type: "number", children: "The step you're on, from 0." },
          {
            name: "onStepSelect",
            type: "(index: number) => void",
            optional: true,
            children: "Makes finished steps buttons.",
          },
          { name: "direction", type: '"row" | "column"', default: '"row"', children: "Which way they run." },
          {
            name: "labels",
            type: "{ done? }",
            default: '"Done"',
            children: "What screen readers hear after a finished step.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the outer element of each.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>Both take the same variables. Sizes follow the font size.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-progress-colour", light: "#262421", dark: "#eae7df", children: "Words, bar and lines." },
          { name: "--anwyn-progress-quiet", light: "#6a665e", dark: "#a19d94", children: "Figures and details." },
          { name: "--anwyn-progress-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Tracks." },
          { name: "--anwyn-progress-light", light: "white at 30%", dark: "white at 70%", children: "The leading end." },
          { name: "--anwyn-progress-good", light: "#3f6b4f", dark: "#8fbf9c", children: "The tick." },
          { name: "--anwyn-progress-error", light: "#a8452f", dark: "#e08a72", children: "Failed." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The bar is a progressbar named by its label, with no value while unknown. Done and failed are announced once.
        The steps are an ordered list with the current one marked; finished steps can be reached with Tab and pressed
        with Enter or Space.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The bar goes straight to each value, an unknown one is a still piece in the middle, and ticks and lines appear
        without drawing.
      </p>
    </DocPage>
  );
}
