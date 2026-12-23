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
import { LineDemo, TabsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "tabs") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Tabs">
        The mark stretches as it travels, and what it opens arrives from the side you went to. Try going from one end to
        the other, and turning back halfway.
      </DocHeader>

      <TabsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The side of the mark that leads is quicker than the side that follows, so it stretches, then gathers itself. The
        words change ink exactly where the mark covers them, letter by letter.
      </p>
      <p className={p}>
        The panels wait to the left and right, in the order of their tabs, so moving feels like moving. If they differ
        in height, the page below glides instead of jumping.
      </p>

      <Blueprint slug="tabs">Halfway from the first tab to the third.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="tabs" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

<Tabs
  label="Landscape"
  defaultValue="valley"
  tabs={[
    { id: "coast", label: "Coast", content: <Coast /> },
    { id: "valley", label: "Valley", content: <Valley /> },
    { id: "forest", label: "Forest", content: <Forest /> },
  ]}
/>`}</Code>

      <h3 className={h3}>A line, for a page&apos;s sections</h3>
      <Code>{`<Tabs mark="line" label="The lodge" tabs={sections} />`}</Code>
      <LineDemo />

      <h3 className={h3}>A switch</h3>
      <p className={p}>
        Leave <C>content</C> out to choose between a few things and show the result yourself. <C>onValueChange</C> tells
        you which.
      </p>
      <Code>{`<Tabs
  label="Billing"
  value={billing}
  onValueChange={setBilling}
  tabs={[{ id: "month", label: "Monthly" }, { id: "year", label: "Yearly" }]}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "tabs", type: "{ id, label, content? }[]", children: "The tabs, in order." },
          { name: "label", type: "string", children: "The list's name for screen readers." },
          { name: "defaultValue", type: "string", default: "the first", children: "The id of the tab to start with." },
          {
            name: "value",
            type: "string",
            optional: true,
            children: "The chosen tab's id, if you keep track of it yourself.",
          },
          {
            name: "onValueChange",
            type: "(id: string) => void",
            optional: true,
            children: "Called when a tab is chosen.",
          },
          { name: "mark", type: '"pill" | "line"', default: '"pill"', children: "What marks the chosen tab." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-tabs-colour", light: "#262421", dark: "#eae7df", children: "The mark." },
          { name: "--anwyn-tabs-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the mark." },
          { name: "--anwyn-tabs-quiet", light: "#6a665e", dark: "#a19d94", children: "Words off it." },
          { name: "--anwyn-tabs-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What it lies in." },
          { name: "--anwyn-tabs-gap", light: "1.5rem", dark: "1.5rem", children: "From the tabs to the panel." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It follows the standard tabs pattern. Tab moves into the list, the left and right arrows choose, Home and End go
        to the ends, and Tab again goes on to the panel. Hidden panels can&apos;t be reached. A list too long for a
        phone scrolls, and brings the chosen tab to the middle.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The mark and the panel change at once.</p>
      <PhotoCredits files={["p1043.jpg", "p1050.jpg", "p1039.jpg", "p29.jpg"]} />
    </DocPage>
  );
}
