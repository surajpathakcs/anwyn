import type { Metadata } from "next";
import Link from "next/link";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ResizableDemo, SnapDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "resizable") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Resizable">
        Panes with an edge you can pull. Pull the folders narrow and keep going: they hold, and then fold away. Where
        two edges meet, take both at once.
      </DocHeader>

      <ResizableDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The edge has weight. It holds for a few pixels at the size a pane started with and at any size you name, then
        catches up with your hand. When a pane is at its smallest it pushes on to the next one, and pulled back,
        everything returns the way it came.
      </p>
      <p className={p}>
        A pane that can fold away doesn&apos;t do it by accident: it stops at its smallest, and only a pull half as far
        again folds it. Its edge stays at the side, with a handle to bring it back.
      </p>
      <p className={p}>
        The sizes are plain CSS, so the server&apos;s first picture is already right, and when the window changes the
        panes keep their proportions. For photographs that open as you point at them, see{" "}
        <Link href="/panels" className="underline underline-offset-4">
          Panels
        </Link>
        .
      </p>

      <Blueprint slug="resizable">
        Pulled past its smallest, the first pane holds. Half that further, it folds.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="resizable" />

      <h2 className={h2}>Usage</h2>
      <p className={p}>It fills the box it&apos;s in, so give that a height.</p>
      <Code>{`import { Resizable, ResizablePanel } from "anwyn/resizable";
import "anwyn/resizable.css";

<div style={{ height: 480 }}>
  <Resizable remember="letters">
    <ResizablePanel label="Folders" defaultSize={22} min="8rem" collapsible>…</ResizablePanel>
    <ResizablePanel label="Letters" defaultSize={33}>…</ResizablePanel>
    <ResizablePanel label="The open letter">…</ResizablePanel>
  </Resizable>
</div>`}</Code>
      <p className={p}>
        The panels go straight inside. A pane can come and go with <C>{"{notes && <ResizablePanel … />}"}</C>.
      </p>

      <h3 className={h3}>One inside another</h3>
      <Code>{`<ResizablePanel label="The open letter">
  <Resizable direction="column">
    <ResizablePanel label="Letter">…</ResizablePanel>
    <ResizablePanel label="Reply">…</ResizablePanel>
  </Resizable>
</ResizablePanel>`}</Code>

      <h3 className={h3}>Sizes that matter</h3>
      <Code>{`<ResizablePanel label="Tides" defaultSize={50} snap={[25, 75]}>…</ResizablePanel>`}</Code>
      <SnapDemo />

      <h3 className={h3}>Folding it with a button of your own</h3>
      <Code>{`<ResizablePanel label="Folders" collapsible collapsed={folded} onCollapsedChange={setFolded}>`}</Code>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Resizable</h3>
      <PropsTable
        rows={[
          { name: "children", type: "ResizablePanel[]", children: "Two or more panes, straight inside." },
          { name: "direction", type: '"row" | "column"', default: '"row"', children: "Side by side, or stacked." },
          {
            name: "remember",
            type: "string",
            optional: true,
            children:
              "Keeps the sizes in the visitor's browser under this name. They're put in place once the page is ready.",
          },
          {
            name: "onLayout",
            type: "(sizes: number[]) => void",
            optional: true,
            children: "Called with every size in percent once an edge comes to rest. 0 is folded away.",
          },
          { name: "labels", type: "{ edge, size, collapsed }", optional: true, children: "What the edges say." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h3 className={h3}>ResizablePanel</h3>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "The pane's name for screen readers. Its edges use it too." },
          {
            name: "defaultSize",
            type: "number",
            default: "what's left",
            children: "Its share to start with, in percent. 0 starts a collapsible one folded away.",
          },
          { name: "min", type: "number | string", default: "10", children: 'The least: percent, or "12rem".' },
          { name: "max", type: "number | string", default: "100", children: "The most, in the same ways." },
          { name: "collapsible", type: "boolean", default: "false", children: "Lets it fold away." },
          {
            name: "collapsed",
            type: "boolean",
            optional: true,
            children: "Whether it's folded, if you keep track of it yourself.",
          },
          {
            name: "onCollapsedChange",
            type: "(collapsed: boolean) => void",
            optional: true,
            children: "Called when it has folded away or opened.",
          },
          { name: "snap", type: "number[]", optional: true, children: "Sizes, in percent, where its edge holds." },
        ]}
      />
      <p className={p}>All other props go to the element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-resize-line",
            light: "#171717 at 14%",
            dark: "#ededed at 16%",
            children: "The hairline.",
          },
          {
            name: "--anwyn-resize-color",
            light: "#171717",
            dark: "#ededed",
            children: "The handle, and the edge that's held.",
          },
        ]}
      />
      <p className={p}>
        A pane scrolls when there&apos;s too much in it; <C>overflow-hidden</C> on it changes that. Put padding on what
        you put in it.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each edge is a separator with a name and a value, such as &quot;Folders 22%&quot;. Tab reaches it, the arrows
        move it by 5%, with Shift by 1%, and Home and End go as far as it can. Enter folds or opens a pane beside it. A
        double click takes it back to where it started, and Escape calls off a pull. What&apos;s folded away can&apos;t
        be reached.
      </p>
      <p className={p}>
        It&apos;s a hairline to look at, but 9px to a mouse and 44px to a finger. Only the edge keeps a finger from
        scrolling, not the panes.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Panes fold, open and step at once. Pulling an edge is the same.</p>
    </DocPage>
  );
}
