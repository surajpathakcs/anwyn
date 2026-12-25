import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { SourcesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "sources") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Sources">
        A small number in the text, and what it stands on, right there. Rest on one, or point at a row of the list to
        see where it was used.
      </DocHeader>

      <SourcesDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Numbers follow the order of the text, and are right from the first picture on, also while the text is still
        being written. A number for several sources goes through them by the arrow keys, in a panel that keeps its size.
        If you copy the text, the numbers stay behind.
      </p>

      <Blueprint slug="sources">The panel opens beside the number, and the row lights up.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="sources" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Cite, SourceList, Sources } from "anwyn/sources";
import "anwyn/sources.css";

<Sources items={sources}>
  <p>
    The last boat is in at 21:40
    <Cite id="timetable" />, and the key is under the blue pot
    <Cite ids={["guests", "house"]} />.
  </p>
  <SourceList />
</Sources>`}</Code>
      <p className={p}>
        Turn your model&apos;s marks into <C>Cite</C> wherever you make its text into elements. Put <C>SourceList</C>{" "}
        after the text: it lists what has been cited, and grows with it. An id that isn&apos;t in <C>items</C> is a
        quiet dot, and takes no number until its source arrives.
      </p>

      <h2 className={h2}>Sources props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "Source[]", children: "What may be cited, in any order." },
          { name: "children", type: "ReactNode", children: "The text, with Cite in it, and the list." },
          { name: "labels", type: "SourceLabels", optional: true, children: "The words it says itself." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>Source</h2>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "What Cite calls it." },
          { name: "title", type: "string", children: "Its name." },
          { name: "href", type: "string", optional: true, children: "Where to read it. Opens in a new tab." },
          { name: "site", type: "string", optional: true, children: "Who it's from. Taken from href if left out." },
          { name: "text", type: "string", optional: true, children: "The very words the text stands on." },
          { name: "picture", type: "string", optional: true, children: "The address of a small picture." },
        ]}
      />

      <h2 className={h2}>Cite props</h2>
      <PropsTable
        rows={[
          { name: "id", type: "string", optional: true, children: "One source." },
          { name: "ids", type: "string[]", optional: true, children: "Or several, under one number mark." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-sources-colour", light: "#262421", dark: "#eae7df", children: "Titles." },
          { name: "--anwyn-sources-quiet", light: "#6a665e", dark: "#a19d94", children: "Numbers, sites and quotes." },
          {
            name: "--anwyn-sources-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 11%",
            children: "Under a number.",
          },
          { name: "--anwyn-sources-lit", light: "#587050", dark: "#9fb993", children: "A number pointed at." },
          { name: "--anwyn-sources-lit-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Its figure." },
          { name: "--anwyn-sources-paper", light: "#fdfcfa", dark: "#2a2926", children: "The panel." },
          { name: "--anwyn-sources-edge", light: "#262421 at 9%", dark: "#eae7df at 13%", children: "Its edge." },
          { name: "--anwyn-sources-width", light: "21rem", dark: "21rem", children: "Its width." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each number is a button named after its sources. It opens when the keyboard gets to it, Tab goes on into the
        panel, and Escape closes it. A finger gets 44 pixels, however small the number looks.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The panel appears and goes at once.</p>
    </DocPage>
  );
}
