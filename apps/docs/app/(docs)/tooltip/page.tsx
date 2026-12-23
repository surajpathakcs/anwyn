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
import { IslandDemo, ToolbarDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "tooltip") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Tooltip">
        A word of help beside what you point at, and a card for links. Rest on one tool, then run along the row.
      </DocHeader>

      <ToolbarDemo />
      <IslandDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The first tooltip waits a moment. After that the same pill moves to whatever you point at and changes its width
        on the way. It comes at once on keyboard focus, and never on a tap.
      </p>
      <p className={p}>
        A preview shows where a link leads and leans a little with the mouse. You give it the words and the photo;
        nothing is fetched from the other site.
      </p>

      <Blueprint slug="tooltip">The pill on its way from a short label to a longer one.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="tooltip" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Preview, Tooltip } from "anwyn/tooltip";
import "anwyn/tooltip.css";

<Tooltip content="Bold" shortcut="Ctrl B">
  <button type="button" aria-label="Bold">B</button>
</Tooltip>`}</Code>

      <h3 className={h3}>A link preview</h3>
      <Code>{`<Preview
  href="/walks/quiraing"
  title="The Quiraing"
  description="A ridge walk above the sea."
  image="/quiraing.jpg"
  site="Walks from the house"
  as={Link}
>
  the Quiraing
</Preview>`}</Code>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Tooltip</h3>
      <PropsTable
        rows={[
          { name: "content", type: "ReactNode", children: "What it says." },
          { name: "children", type: "ReactElement", children: "The one element it describes." },
          {
            name: "side",
            type: '"top" | "bottom" | "left" | "right"',
            default: '"top"',
            children: "Where it prefers.",
          },
          { name: "delay", type: "number", default: "450", children: "Milliseconds of hover before it shows." },
          { name: "shortcut", type: "string", optional: true, children: "Key caps, with a space between keys." },
          { name: "className", type: "string", optional: true, children: "For the pill." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h3 className={h3}>Preview</h3>
      <PropsTable
        rows={[
          { name: "href", type: "string", children: "Where the link goes." },
          { name: "title", type: "ReactNode", children: "The card's first line." },
          { name: "description", type: "ReactNode", optional: true, children: "A line under it." },
          { name: "image", type: "string", optional: true, children: "The card's photo." },
          { name: "site", type: "ReactNode", optional: true, children: "Where it leads." },
          { name: "as", type: "ElementType", default: '"a"', children: "What renders the link." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "The card's palette." },
        ]}
      />
      <p className={p}>All other props go to the link.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-tooltip-colour", light: "#262421", dark: "#eae7df", children: "The pill." },
          { name: "--anwyn-tooltip-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Its words." },
          { name: "--anwyn-preview-colour", light: "#262421", dark: "#eae7df", children: "The card's title." },
          { name: "--anwyn-preview-quiet", light: "#6a665e", dark: "#a19d94", children: "Its other lines." },
          { name: "--anwyn-preview-paper", light: "#fdfcfa", dark: "#2a2926", children: "The card." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The element is described by the tooltip with <C>aria-describedby</C>, shown or not. An icon button still needs
        its own name. The mouse can move onto the pill, and Escape hides it. The preview card is hidden from screen
        readers, so the link reads as a plain link. Neither shows on touch.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>They appear and leave at once, with no travel and no lean.</p>
      <PhotoCredits files={["p1018.jpg", "p1039.jpg", "p1050.jpg"]} />
    </DocPage>
  );
}
