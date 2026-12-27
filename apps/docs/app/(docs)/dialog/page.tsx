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
import { DialogDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "dialog") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Dialog">
        It opens out of the button you pressed and folds back into it. The other two are drawers: pull them by the
        heading to close them.
      </DocHeader>

      <DialogDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A dialog starts exactly over its button, at the same size and in the same colour, and is uncovered as it travels
        to the middle. Its words never reflow on the way. Change your mind halfway and it turns round from where it is.
      </p>
      <p className={p}>
        A drawer follows your finger, and the page behind clears as you pull. Let go early and it goes home. Throw it
        and it leaves.
      </p>

      <Blueprint slug="dialog">The dialog is its full size all along. Only the part you can see grows.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="dialog" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Dialog } from "anwyn/dialog";
import "anwyn/dialog.css";

const [open, setOpen] = useState(false);

<button onClick={() => setOpen(true)}>Stay here</button>

<Dialog open={open} onClose={() => setOpen(false)} title="How long will you stay?">
  <Nights />
</Dialog>`}</Code>
      <p className={p}>
        It finds the button by itself. Keep the dialog mounted and change <C>open</C>; if you take it out of the page
        instead, it can&apos;t fold back.
      </p>

      <h3 className={h3}>Drawers</h3>
      <Code>{`<Dialog side="right" title="Your trip" open={open} onClose={close}>…</Dialog>
<Dialog side="bottom" title="Ask the keeper" open={open} onClose={close}>…</Dialog>`}</Code>
      <p className={p}>
        On narrow screens a dialog in the middle becomes a drawer at the bottom, where a thumb can reach it.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "open", type: "boolean", children: "Whether it's open." },
          {
            name: "onClose",
            type: "() => void",
            children: "Called by the close button, Escape, a press outside, or a pull.",
          },
          { name: "title", type: "ReactNode", children: "Its heading, and its name for screen readers." },
          { name: "text", type: "ReactNode", optional: true, children: "A line under the heading." },
          { name: "children", type: "ReactNode", optional: true, children: "What it's about." },
          {
            name: "side",
            type: '"center" | "right" | "bottom"',
            default: '"center"',
            children: "Where it comes to rest.",
          },
          { name: "closeLabel", type: "string", default: '"Close"', children: "The close button's name." },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette it uses. Auto follows the visitor's system setting.",
          },
        ]}
      />
      <p className={p}>All other props go to the dialog element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-dialog-width", light: "27rem", dark: "27rem", children: "How wide it is at most." },
          { name: "--anwyn-dialog-radius", light: "1.75rem", dark: "1.75rem", children: "Its corners." },
          { name: "--anwyn-dialog-pad", light: "1.75rem", dark: "1.75rem", children: "The space inside." },
          { name: "--anwyn-dialog-paper", light: "#ffffff", dark: "#1e1e1e", children: "Its face." },
          { name: "--anwyn-dialog-ink", light: "#1e1e1e", dark: "#ededed", children: "Its words." },
          { name: "--anwyn-dialog-quiet", light: "#666666", dark: "#a1a1a1", children: "Its quieter words." },
          { name: "--anwyn-dialog-shade", light: "#181612 at 42%", dark: "#000 at 60%", children: "Over the page." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s the browser&apos;s own modal dialog, so the page behind can&apos;t be reached or read while it&apos;s
        open. The focus starts on its first control, or on the one with <C>autoFocus</C>, and goes back to the button
        afterwards. Pulling is an extra: the close button and Escape always work.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It opens and closes at once. A drawer still follows your finger.</p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p15.jpg"]} />
    </DocPage>
  );
}
