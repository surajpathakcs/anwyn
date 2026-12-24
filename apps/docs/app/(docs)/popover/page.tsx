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
import { GuestDemo, RatesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "popover") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Popover">
        Anything you like, beside the button that opened it. Open the rates, then scroll the page. Rest the mouse on the
        guest&apos;s name.
      </DocHeader>

      <RatesDemo />
      <GuestDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The panel grows from the button&apos;s own edge and goes back into it. It follows its button while the page
        scrolls, takes the other side when that has more room, and closes when the button is out of sight. It never
        leaves the window: a panel taller than its room scrolls inside.
      </p>
      <p className={p}>
        A press outside closes it and still does what it was meant to do. A finger that scrolls the page isn&apos;t a
        press. One panel can open another, and closing the first closes both.
      </p>

      <Blueprint slug="popover">The panel under its button, and the point on the edge it grows from.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="popover" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Popover } from "anwyn/popover";
import "anwyn/popover.css";

<Popover label="Rates" content={<Rates />}>
  <button type="button">Rates</button>
</Popover>`}</Code>

      <h3 className={h3}>Closing it from inside</h3>
      <p className={p}>
        Give <C>content</C> a function and it&apos;s handed a way to close. What&apos;s inside leaves the page when the
        panel closes, so keep anything half written in your own state.
      </p>
      <Code>{`<Popover
  label="A note"
  content={(close) => <NoteForm onSaved={close} />}
>
  <button type="button">Add a note</button>
</Popover>`}</Code>

      <h3 className={h3}>On hover</h3>
      <p className={p}>
        <C>openOn=&quot;hover&quot;</C> opens it under a resting mouse and on keyboard focus. A press keeps it open. A
        finger opens it with a tap.
      </p>
      <Code>{`<Popover openOn="hover" align="start" label={guest.name} content={<Guest {...guest} />}>
  <button type="button">{guest.name}</button>
</Popover>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactElement", children: "The button. It has to pass on its ref and props." },
          {
            name: "content",
            type: "ReactNode | ((close) => ReactNode)",
            children: "What the panel holds.",
          },
          {
            name: "label",
            type: "string",
            optional: true,
            children: "The panel's name for screen readers. Without it, the button names it.",
          },
          {
            name: "side",
            type: '"top" | "bottom" | "left" | "right"',
            default: '"bottom"',
            children: "The side it prefers.",
          },
          {
            name: "align",
            type: '"start" | "center" | "end"',
            default: '"center"',
            children: "Which edge of the button it lines up with.",
          },
          { name: "openOn", type: '"press" | "hover"', default: '"press"', children: "What opens it." },
          { name: "arrow", type: "boolean", default: "false", children: "A small arrow towards the button." },
          {
            name: "open",
            type: "boolean",
            optional: true,
            children: "Whether it's open, if you keep track of that yourself.",
          },
          { name: "defaultOpen", type: "boolean", default: "false", children: "Whether it starts open." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            optional: true,
            children: "Called when the visitor opens or closes it.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the panel, and so do className, style and ref.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        Classes on the panel win: <C>w-80</C>, <C>p-0</C> or <C>rounded-xl</C> do what they say. The arrow takes the
        panel&apos;s background.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-popover-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-popover-paper", light: "#fdfcfa", dark: "#2a2926", children: "The panel." },
          {
            name: "--anwyn-popover-edge",
            light: "#262421 at 9%",
            dark: "#eae7df at 13%",
            children: "The hairline around it.",
          },
          {
            name: "--anwyn-popover-width",
            light: "24rem",
            dark: "24rem",
            children: "The widest it gets by itself.",
          },
          { name: "--anwyn-popover-ring", light: "the words", dark: "the words", children: "The focus outline." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The button says that it opens a dialog and whether it&apos;s open. The panel is a dialog that isn&apos;t modal,
        so the page around it can still be used. The focus goes to the first thing inside that can take it, or to the
        panel. When a finger opens it and the first thing is a text field, the panel takes the focus instead, so the
        phone&apos;s keyboard doesn&apos;t cover it.
      </p>
      <p className={p}>
        Tab past the end closes it and goes on to what comes after the button. Escape closes the innermost panel and
        gives the focus back. With <C>openOn=&quot;hover&quot;</C> the focus stays on the button, and Tab goes in.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It appears and leaves at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The panel is put in the page right after its button, and shown above everything by the browser. HTML allows no
        such block inside a <C>p</C>, so in running text use a <C>div</C>. In a form, fields in the panel belong to that
        form.
      </p>
      <PhotoCredits files={["p28.jpg", "p1018.jpg"]} />
    </DocPage>
  );
}
