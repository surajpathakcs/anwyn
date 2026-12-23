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
import { CareerDemo, ChangelogDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "timeline") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Timeline">
        The line is inked as you read. Each mark fills as the ink gets to it, and the year stays beside you and rolls
        over to the next. Scroll down, then back.
      </DocHeader>

      <CareerDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The ink reaches a little below the middle of the window, where you are likely to be reading, and still finishes
        when the page runs out. Where there&apos;s room, one year stays at the side and only the digits that change
        move. On a narrow screen each year stays at the top of its own entries.
      </p>

      <Blueprint slug="timeline">Ink down to the reading point, the year held beside it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="timeline" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Timeline } from "anwyn/timeline";
import "anwyn/timeline.css";

<Timeline
  label="Work"
  items={[
    { id: "own", year: "2023", title: "Went out on my own", detail: <p>The long story.</p> },
    { id: "staff", year: "2019", title: "Staff photographer", place: "The Northern Review" },
  ]}
/>`}</Code>

      <h3 className={h3}>A changelog</h3>
      <p className={p}>
        <C>year</C> is any short word. Neighbours with the same one share it.
      </p>
      <Code>{`<Timeline items={[{ id: "online", year: "v2.1", title: "Book a room online" }]} />`}</Code>
      <ChangelogDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, year?, when?, title, place?, text?, detail?, media? }[]",
            children: "The entries, from the top down.",
          },
          { name: "label", type: "string", optional: true, children: "The list's name for screen readers." },
          {
            name: "open",
            type: "string[]",
            optional: true,
            children: "The ids of the open entries, if you keep track of them yourself.",
          },
          {
            name: "defaultOpen",
            type: "string[]",
            default: "[]",
            children: "The ids of the entries open at the start.",
          },
          {
            name: "onOpenChange",
            type: "(ids: string[]) => void",
            optional: true,
            children: "Called when a detail is opened or closed.",
          },
          {
            name: "labels",
            type: "{ more?, less? }",
            default: '"More", "Less"',
            children: "The words on the button for a detail.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        Everything is sized from the font size. Set the paper to your page&apos;s ground, and the top to clear any
        header of yours.
      </p>
      <VarsTable
        rows={[
          {
            name: "--anwyn-timeline-colour",
            light: "#262421",
            dark: "#eae7df",
            children: "The ink and current title.",
          },
          { name: "--anwyn-timeline-quiet", light: "#6a665e", dark: "#a19d94", children: "Other titles, small lines." },
          {
            name: "--anwyn-timeline-line",
            light: "#262421 at 18%",
            dark: "#eae7df at 20%",
            children: "The bare line.",
          },
          { name: "--anwyn-timeline-paper", light: "#fbfaf6", dark: "#1b1a17", children: "Behind marks and years." },
          { name: "--anwyn-timeline-top", light: "6rem", dark: "6rem", children: "Where the year stays." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a list of years, each holding a list of entries, and every year is read out. The rolling year and the line
        are hidden from screen readers. A detail&apos;s button says whether it is open and names its entry, and a closed
        detail can&apos;t be reached. Titles away from the reading point are quieter but keep their contrast. Without
        scripts the line is inked, and every detail is open.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The line is all ink and every mark is filled. The year and the details change at once.</p>
      <PhotoCredits files={["p29.jpg"]} />
    </DocPage>
  );
}
