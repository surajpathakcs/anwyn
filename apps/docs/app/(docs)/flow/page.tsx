import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { FlowDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "flow") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Flow diagram">
        What happens to a refund request. Run it, move a step, or pull a line from the dot on its edge to another step.
      </DocHeader>

      <Views slug="flow">
        <FlowDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        You give it steps and the lines between them. It finds a place for each, so that lines run one way and no step
        covers another, and lays them out again when one is added. That suits a workflow, an approval, or what an AI
        agent did and in which order.
      </p>
      <p className={p}>
        It only shows, until you say otherwise. Each callback you give turns on one kind of change: moving, joining, or
        taking away.
      </p>

      <Blueprint slug="flow">You never work out a coordinate.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="flow" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Flow } from "anwyn/flow";
import "anwyn/flow.css";

<Flow
  label="Refund request"
  steps={[
    { id: "ask", title: "Request comes in", status: "done" },
    { id: "check", title: "Check the order", status: "running" },
    { id: "pay", title: "Pay it back" },
  ]}
  lines={[
    { from: "ask", to: "check" },
    { from: "check", to: "pay", label: "Under £100" },
  ]}
/>`}</Code>
      <p className={p}>To let people change it, keep the steps and lines yourself:</p>
      <Code>{`<Flow
  label="Refund request"
  steps={steps}
  lines={lines}
  onMove={(id, place) =>
    setSteps((all) => all.map((step) => (step.id === id ? { ...step, ...place } : step)))
  }
  onJoin={(from, to) => setLines((all) => [...all, { from, to }])}
  onRemoveStep={(id) => {
    setSteps((all) => all.filter((step) => step.id !== id));
    setLines((all) => all.filter((line) => line.from !== id && line.to !== id));
  }}
/>`}</Code>
      <p className={p}>
        Steps and lines are plain objects, so what you save is what you show. A step with both <C>x</C> and <C>y</C>{" "}
        stays where you put it; the others are laid out.
      </p>

      <h2 className={h2}>Your own steps</h2>
      <p className={p}>
        <C>renderStep</C> draws the inside of a step. Its size is measured, so a tall one gets the room it needs.
        Buttons and fields inside it work as usual and don&apos;t start a move.
      </p>
      <Code>{`<Flow renderStep={(step) => <ToolCall call={calls[step.id]} />} … />`}</Code>

      <h2 className={h2}>What it isn&apos;t for</h2>
      <p className={p}>
        Every step is drawn, seen or not. A few hundred are fine; for thousands, or for steps inside steps, use a full
        diagram library such as React Flow.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "steps", type: "FlowStep[]", children: "The boxes." },
          {
            name: "lines",
            type: "FlowLine[]",
            children: "What joins them. One to a step that isn't there is left out.",
          },
          { name: "label", type: "string", children: "What it shows, for screen readers." },
          {
            name: "direction",
            type: '"auto" | "right" | "down"',
            default: '"auto"',
            children: "Which way it goes. On its own: right, and down in a narrow place such as a phone.",
          },
          { name: "onMove", type: "(id, { x, y }) => void", optional: true, children: "Lets steps be moved." },
          { name: "onJoin", type: "(from, to) => void", optional: true, children: "Lets lines be drawn." },
          {
            name: "canJoin",
            type: "(from, to) => boolean",
            optional: true,
            children: "Which lines may be drawn. By default, any two steps that aren't joined that way yet.",
          },
          { name: "onRemoveStep", type: "(id) => void", optional: true, children: "Lets steps be taken away." },
          { name: "onRemoveLine", type: "(line) => void", optional: true, children: "Lets lines be taken away." },
          { name: "onStepPress", type: "(id) => void", optional: true, children: "A step was pressed." },
          { name: "renderStep", type: "(step) => ReactNode", optional: true, children: "Draws the inside of a step." },
          { name: "labels", type: "Partial<FlowLabels>", optional: true, children: "The words it says." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>Each step:</p>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "What lines call it." },
          { name: "title", type: "string", children: "What people see and hear." },
          { name: "text", type: "ReactNode", optional: true, children: "A quieter second line." },
          { name: "icon", type: "ReactNode", optional: true, children: "A small drawing before the title." },
          {
            name: "status",
            type: '"waiting" | "running" | "done" | "failed"',
            optional: true,
            children: "How it's going. Each has its own shape as well as its colour.",
          },
          { name: "x, y", type: "number", optional: true, children: "Its place, if you have one." },
        ]}
      />
      <p className={p}>Each line:</p>
      <PropsTable
        rows={[
          { name: "from, to", type: "string", children: "The steps it joins, by id." },
          { name: "label", type: "string", optional: true, children: "A word or two in its middle." },
          { name: "active", type: "boolean", default: "false", children: "Something is going along it now." },
          { name: "id", type: "string", optional: true, children: "Needed only when two lines join the same steps." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-flow-height", light: "26rem", children: "How tall the window is." },
          { name: "--anwyn-flow-width", light: "13rem", children: "How wide a step is. In a narrow place, 10.5rem." },
          { name: "--anwyn-flow-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-flow-quiet", light: "#6a665e", dark: "#a19d94", children: "Quieter words." },
          { name: "--anwyn-flow-ground", light: "#f6f4ee", dark: "#171613", children: "Behind it all." },
          { name: "--anwyn-flow-dot", light: "#262421 at 13%", dark: "#eae7df at 12%", children: "The dots on it." },
          { name: "--anwyn-flow-card", light: "#fefdfa", dark: "#262521", children: "A step." },
          { name: "--anwyn-flow-edge", light: "#262421 at 16%", dark: "#eae7df at 17%", children: "Around a step." },
          { name: "--anwyn-flow-line", light: "#a19c91", dark: "#7b776e", children: "Lines." },
          { name: "--anwyn-flow-active", light: "#3f6b4f", dark: "#8fbf9c", children: "What is running." },
          { name: "--anwyn-flow-done", light: "#3f6b4f", dark: "#8fbf9c", children: "The tick." },
          { name: "--anwyn-flow-failed", light: "#a8452f", dark: "#e08a72", children: "The cross." },
        ]}
      />

      <h2 className={h2}>Moving about</h2>
      <p className={p}>
        A diagram too large to read whole opens at its start, and a button shows all of it. Drag the sheet to move it.
        The wheel scrolls the page as always, and zooms with Ctrl or a pinch. On a touch screen, a finger that goes up
        or down scrolls the page, two fingers zoom, and a step is picked up by holding it.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Tab goes from step to step and brings each into view. A step is read with its status and the steps it leads to.
        The arrow keys move it, further with Shift, and Delete takes it away. To join two, press Enter on the first
        one&apos;s handle, then on the other step; Escape stops.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Zooming is immediate, and what is running is shown without moving.</p>
    </DocPage>
  );
}
