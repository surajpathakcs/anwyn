import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { QuestionsDemo, RoomsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "accordion") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Accordion">
        Questions that open to their answers. Try your browser&apos;s find on page for a word like kippers: the right
        row opens by itself.
      </DocHeader>

      <QuestionsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A row opens to the height of its answer, and the words settle in just behind the edge. Turn back halfway and it
        turns from where it is.
      </p>
      <p className={p}>
        With one row open at a time, opening a lower one closes the one above. The page scrolls by the same amount, so
        the title you pressed stays under your finger.
      </p>

      <Blueprint slug="accordion">One row open, its words following the edge down.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="accordion" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";

<Accordion
  items={[
    { id: "dogs", title: "Can we bring the dog?", content: <p>Please do.</p> },
    { id: "wifi", title: "Is there wifi?", content: <p>Yes.</p> },
  ]}
/>`}</Code>

      <h3 className={h3}>Several at once</h3>
      <Code>{`<Accordion multiple defaultValue={["loft", "harbour"]} items={rooms} />`}</Code>
      <RoomsDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "{ id, title, content, disabled? }[]", children: "The rows, in order." },
          { name: "multiple", type: "boolean", default: "false", children: "Whether several can be open at once." },
          { name: "defaultValue", type: "string[]", default: "[]", children: "The rows open at the start." },
          {
            name: "value",
            type: "string[]",
            optional: true,
            children: "The open rows, if you keep track of them yourself.",
          },
          {
            name: "onValueChange",
            type: "(value: string[]) => void",
            optional: true,
            children: "Called when the open rows change.",
          },
          { name: "headingLevel", type: "2 | 3 | 4 | 5", default: "3", children: "The level of each title's heading." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element. It takes its type size from there.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-accordion-colour", light: "#262421", dark: "#eae7df", children: "Open and hovered titles." },
          {
            name: "--anwyn-accordion-quiet",
            light: "#6a665e",
            dark: "#a19d94",
            children: "Closed titles and answers.",
          },
          {
            name: "--anwyn-accordion-line",
            light: "#262421 at 12%",
            dark: "#eae7df at 15%",
            children: "The lines between rows.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each title is a button inside a real heading, and each answer is a region named by it. Enter and Space open and
        close. Up and Down move between titles, Home and End go to the first and last. Closed answers use{" "}
        <C>hidden=&quot;until-found&quot;</C>, so find on page can open them where the browser supports it. Printing
        shows every answer.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Rows open and close at once, and the pressed title still keeps its place.</p>
    </DocPage>
  );
}
