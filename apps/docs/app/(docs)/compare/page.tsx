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
import { PrintDemo, SchemeDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "compare") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Compare">
        Two pictures under one edge. Drag it, or give it a push and let it glide. The arrow keys move it too.
      </DocHeader>

      <PrintDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A press brings the edge to your finger on a spring, and from there it stays with you. Let go while moving and it
        carries on, losing speed, and stops softly at the ends. A vertical swipe still scrolls the page.
      </p>
      <p className={p}>The first time it comes into view it moves once, to show that it can.</p>

      <Blueprint slug="compare">One picture cut by a line, over another.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="compare" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Compare } from "anwyn/compare";
import "anwyn/compare.css";

<Compare
  before={{ src: "/house-1968.jpg", alt: "The house in 1968, with a slate porch" }}
  after={{ src: "/house.jpg", alt: "The house today, with a glass porch" }}
  beforeLabel="1968"
  afterLabel="Today"
/>`}</Code>

      <h3 className={h3}>Anything on either side</h3>
      <p className={p}>
        Either side can be any content, such as a live card. Links and buttons inside still work, and a press on them
        doesn&apos;t move the edge. Give each side a background, or the one beneath shows through. With <C>follow</C>,
        the edge goes where the mouse is, without a press.
      </p>
      <Code>{`<Compare before={<Card theme="light" />} after={<Card theme="dark" />} />`}</Code>
      <SchemeDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "before", type: "{ src, alt } | ReactNode", children: "Shown from the start edge to the line." },
          { name: "after", type: "{ src, alt } | ReactNode", children: "Shown past the line." },
          { name: "beforeLabel", type: "ReactNode", optional: true, children: "Words in the before corner." },
          { name: "afterLabel", type: "ReactNode", optional: true, children: "Words in the after corner." },
          {
            name: "value",
            type: "number",
            optional: true,
            children: "How much of the before side shows, 0 to 100, if you keep track of it yourself.",
          },
          { name: "defaultValue", type: "number", default: "50", children: "Where the edge starts." },
          {
            name: "onValueChange",
            type: "(value: number) => void",
            optional: true,
            children: "Called with where the edge is headed.",
          },
          { name: "label", type: "string", default: '"Compare"', children: "The slider's name for screen readers." },
          {
            name: "valueText",
            type: "(value: number) => string",
            default: '"50% before"',
            children: "What screen readers say for a value.",
          },
          { name: "follow", type: "boolean", default: "false", children: "The edge follows a hovering mouse." },
        ]}
      />
      <p className={p}>All other props go to the outer div, and so do className, style and ref.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>The handle and labels sit on your pictures, so they look the same in light and dark.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-compare-line", light: "#fffdf8", dark: "#fffdf8", children: "The edge." },
          {
            name: "--anwyn-compare-glass",
            light: "#fffdf8 at 74%",
            dark: "#fffdf8 at 74%",
            children: "The handle.",
          },
          { name: "--anwyn-compare-ink", light: "#262421", dark: "#262421", children: "The chevrons." },
          { name: "--anwyn-compare-label", light: "#fbfaf6", dark: "#fbfaf6", children: "Label words." },
          {
            name: "--anwyn-compare-label-bed",
            light: "#1c1b18 at 66%",
            dark: "#1c1b18 at 66%",
            children: "Behind the labels.",
          },
          { name: "--anwyn-compare-ring", light: "currentColor", dark: "currentColor", children: "Focus ring." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a slider. Arrows move it by one, Page Up and Page Down by more, and Home and End go to the ends. Screen
        readers hear a value such as &quot;50% before&quot;. Both sides are read, so say in each alt what differs.
        Escape during a drag puts the edge back.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>No first showing, no spring and no glide. The edge is where you put it.</p>
      <PhotoCredits files={["p1015.jpg"]} />
    </DocPage>
  );
}
