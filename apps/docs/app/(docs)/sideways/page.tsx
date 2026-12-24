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
  Table,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { SidewaysDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "sideways") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Sideways">
        A stretch of the page that travels sideways as you scroll down. For a project&apos;s story, a year in photos or
        a process. Scroll on, and it carries you along.
      </DocHeader>

      <SidewaysDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The section holds still in the window while your scrolling moves its stops across. When the last one has
        arrived, the page goes on down. A sideways swipe on a trackpad works too.
      </p>
      <p className={p}>
        On touch screens, in narrow windows, and when the stops already fit or are too tall for the window, the page is
        left alone. The stops sit in an ordinary sideways scroller that snaps, with the next one peeking in.
      </p>

      <Blueprint slug="sideways">The window stands still. Scrolling down moves the stops across it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="sideways" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Sideways } from "anwyn/sideways";
import "anwyn/sideways.css";

<Sideways label="A year on the hill" heading={<h2>From the first snow to the last</h2>}>
  <Season month="January" />
  <Season month="March" />
  <Season month="May" />
</Sideways>`}</Code>

      <h3 className={h3}>Drifting pictures and links</h3>
      <p className={p}>
        A picture marked <C>data-anwyn-drift</C> lags a little behind, by up to 4% of its width. Put it in a frame with{" "}
        <C>overflow: hidden</C>. A link to an <C>#id</C> inside a stop scrolls to it.
      </p>
      <Code>{`<div style={{ overflow: "hidden" }}>
  <img src="/june.jpg" alt="Clipping day" data-anwyn-drift />
</div>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "Its name for screen readers." },
          {
            name: "children",
            type: "ReactNode",
            optional: true,
            children: "The stops, one each, at their own widths.",
          },
          { name: "gap", type: "string", default: '"1.5rem"', children: "The space between stops." },
          {
            name: "pad",
            type: "string",
            default: '"max(1.5rem, (100vw - 72rem) / 2)"',
            children: "The room at both ends.",
          },
          { name: "pace", type: "number", default: "1", children: "Pixels across for each pixel down, 0.25 to 4." },
          { name: "progress", type: "boolean", default: "true", children: "A hairline that fills on the way." },
          { name: "heading", type: "ReactNode", optional: true, children: "Stays put above the stops." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the section, and so do className, style and ref.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-sideways-colour", light: "#262421", dark: "#eae7df", children: "Words, hairline and ring." },
          {
            name: "--anwyn-sideways-line",
            light: "#262421 at 14%",
            dark: "#eae7df at 18%",
            children: "The hairline not yet filled.",
          },
          { name: "--anwyn-sideways-gap", light: "1.5rem", dark: "1.5rem", children: "Between stops. The gap prop." },
          {
            name: "--anwyn-sideways-pad",
            light: "max(1.5rem, (100vw - 72rem) / 2)",
            dark: "max(1.5rem, (100vw - 72rem) / 2)",
            children: "At both ends. The pad prop.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The stops are a list inside a region with your label. When Tab reaches something in a stop out of sight, the
        page scrolls to bring it in.
      </p>
      <Table
        head={["Key", "What it does, with the region focused"]}
        rows={[
          ["Right", "To the next stop. From right to left, the one before."],
          ["Left", "To the stop before. From right to left, the next one."],
        ]}
      />

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>An ordinary sideways scroller. The page&apos;s scroll is left alone and nothing drifts.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        An ancestor with <C>overflow: hidden</C> stops the section from holding still; use <C>overflow: clip</C> there.
        It should be as wide as the window when the stops run edge to edge. Without JavaScript it scrolls sideways, and
        in print the stops wrap.
      </p>
      <PhotoCredits files={["p29.jpg", "p15.jpg", "p28.jpg", "p10.jpg", "p1043.jpg", "p1018.jpg"]} />
    </DocPage>
  );
}
