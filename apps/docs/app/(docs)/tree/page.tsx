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
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TreeDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "tree") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Tree">
        Files and folders. A folder opens like a drawer, and what&apos;s inside slides out from under it. Drag a file
        somewhere else.
      </DocHeader>

      <TreeDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        For docs, a project&apos;s files, a file picker or settings in sections. Each file&apos;s ending picks a quiet
        mark for code, text, pictures and data. A long name is cut in the middle, so its ending stays.
      </p>
      <p className={p}>
        With <C>onMove</C>, things can be dragged: by mouse at once, by finger after a short hold. A line shows where it
        would land, a folder lights up to take it, and resting on a closed folder opens it. Near an edge, whatever the
        tree is in scrolls.
      </p>

      <Blueprint slug="tree">The items slide out from under their folder.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="tree" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Tree } from "anwyn/tree";

<Tree
  label="Website"
  items={[
    { id: "rooms", name: "rooms", items: [{ id: "loft", name: "loft.md" }] },
    { id: "home", name: "index.html" },
  ]}
  onSelect={(item) => show(item.id)}
/>`}</Code>
      <p className={p}>
        To let things be moved, keep the items in state. Leave them as they were and the move is not taken.
      </p>
      <Code>{`const [items, setItems] = useState(site);

<Tree label="Website" items={items} onMove={(next, move) => setItems(next)} />`}</Code>
      <p className={p}>
        To fetch a folder when it first opens, give it <C>items: []</C> and fill them in <C>onLoad</C>.
      </p>
      <Code>{`<Tree label="Website" items={items} onLoad={async (folder) => setItems(await fill(folder.id))} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, name, items?, icon?, note?, href?, disabled? }[]",
            children: "The top level. An item with items is a folder.",
          },
          { name: "label", type: "string", children: "The tree's name for screen readers." },
          { name: "open", type: "string[]", optional: true, children: "The open folders, when you keep them." },
          { name: "defaultOpen", type: 'string[] | "all"', default: "[]", children: "Open at the start." },
          { name: "onOpenChange", type: "(open: string[]) => void", optional: true, children: "A folder turned." },
          { name: "selected", type: "string | null", optional: true, children: "The chosen item, when you keep it." },
          { name: "defaultSelected", type: "string | null", default: "null", children: "Chosen at the start." },
          { name: "onSelect", type: "(item) => void", optional: true, children: "An item was chosen." },
          { name: "onMove", type: "(items, move) => void", optional: true, children: "Makes it draggable." },
          {
            name: "onLoad",
            type: "(item) => Promise<void>",
            optional: true,
            children: "Called when an empty folder first opens.",
          },
          {
            name: "as",
            type: "ElementType",
            default: '"a"',
            children: "The component each link is rendered with. In a server component, use render.",
          },
          {
            name: "render",
            type: "ReactElement",
            optional: true,
            children:
              "A finished link to make each one from, such as <Link href='/' />. Works from a server component.",
          },
          { name: "labels", type: "Partial<TreeLabels>", optional: true, children: "What it says, for translating." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-tree-color", light: "#171717", dark: "#ededed", children: "Words and the current line." },
          { name: "--anwyn-tree-quiet", light: "#666666", dark: "#a1a1a1", children: "Icons and notes." },
          { name: "--anwyn-tree-bed", light: "#171717 at 8.5%", dark: "#ededed at 11%", children: "The chosen row." },
          { name: "--anwyn-tree-hover", light: "#171717 at 4.5%", dark: "#ededed at 6%", children: "Under the mouse." },
          { name: "--anwyn-tree-line", light: "#171717 at 14%", dark: "#ededed at 16%", children: "The hairlines." },
          { name: "--anwyn-tree-row", light: "2em", children: "A row's height, 44px at least on touch." },
          {
            name: "--anwyn-tree-indent",
            light: "clamp(0.6em, 4cqi, 1.25em)",
            children: "Each level's step, smaller when narrow.",
          },
        ]}
      />
      <p className={p}>It fills the width it is given. Everything is in em, so the font size scales it.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A tree with one tab stop. Up and down go through what is showing. Right opens a folder, then goes in; left
        closes it, then goes out (the other way round in right to left). Home and End go to the ends, typing finds a
        name, <C>*</C> opens all the folders beside it, and Enter or Space chooses. With <C>onMove</C>, Control or
        Command with up and down moves an item among its neighbours, and with left and right out of or into a folder.
        Every move is said.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Folders open at once, the marks jump to their rows and the loading ring stands still.</p>
      <PhotoCredits files={["p1015.jpg", "p15.jpg"]} />
    </DocPage>
  );
}
