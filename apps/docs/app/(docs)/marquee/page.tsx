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
import { MakersDemo, NotesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "marquee") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Marquee">
        A band that keeps going round. Take hold of it and throw it either way, or scroll the page and watch it lean.
      </DocHeader>

      <MakersDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It repeats what you give it as often as the width needs, so there is never a hole. A throw keeps its speed, then
        eases to its own pace in the direction you threw it. Under the mouse it slows to rest.
      </p>

      <Blueprint slug="marquee">One group, its copy, and the window they pass.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="marquee" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";

<Marquee label="Our partners">
  {partners.map((partner) => (
    <a key={partner.id} href={partner.url}>{partner.name}</a>
  ))}
</Marquee>`}</Code>

      <h3 className={h3}>Two rows, opposite ways</h3>
      <Code>{`<Marquee label="Notes, row 1" speed={18} lean={false}>{first}</Marquee>
<Marquee label="Notes, row 2" speed={-18} lean={false}>{second}</Marquee>`}</Code>
      <NotesDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", children: "What goes round." },
          { name: "label", type: "string", children: "Its name for screen readers." },
          { name: "speed", type: "number", default: "40", children: "Pixels a second. Negative goes the other way." },
          { name: "gap", type: "number | string", default: '"3em"', children: "The space between things." },
          { name: "lean", type: "boolean", default: "true", children: "Whether it leans when it hurries." },
          { name: "pauseOnHover", type: "boolean", default: "true", children: "Whether the mouse brings it to rest." },
          { name: "fade", type: "boolean", default: "true", children: "Whether its ends are soft." },
          {
            name: "direction",
            type: '"row" | "column"',
            default: '"row"',
            children: "A column goes up and down, and needs a height (20em unless you give one).",
          },
          { name: "labels", type: "{ pause?, play? }", optional: true, children: "The pause button's names." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "The button's palette." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-marquee-gap", light: "3em", dark: "3em", children: "Between things." },
          { name: "--anwyn-marquee-fade", light: "8%", dark: "8%", children: "How long each soft end is." },
          { name: "--anwyn-marquee-colour", light: "#262421", dark: "#eae7df", children: "The pause button." },
          { name: "--anwyn-marquee-ink", light: "#fbfaf6", dark: "#1b1a17", children: "The sign on it." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Screen readers hear one set of things; the copies are hidden and can&apos;t be focused. Focusing a link inside
        brings it into view and stops the band. A pause button appears under the mouse or with the focus, and stays on
        touch screens. A drag never follows a link.
      </p>
      <p className={p}>
        In a <C>column</C>, a finger scrolls the page as usual; only the mouse drags it.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It doesn&apos;t move by itself. It can still be dragged, and doesn&apos;t carry on after.</p>
      <PhotoCredits files={["p1050.jpg", "p1043.jpg", "p15.jpg", "p10.jpg", "p28.jpg"]} />
    </DocPage>
  );
}
