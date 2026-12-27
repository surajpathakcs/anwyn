import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { RoomsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "confirm") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Confirm">
        Ask before something that can&apos;t be undone, in one line. It grows out of the button that was pressed, and
        gives the answer back to the line that asked.
      </DocHeader>

      <RoomsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        <C>await confirm(…)</C> resolves true for yes and false for no. One question shows at a time, and the others
        wait. On a phone it lies at the bottom, within reach of a thumb.
      </p>
      <p className={p}>
        Give it <C>onConfirm</C> and it stays while that runs, and says why if it rejects, so it can be tried again. If
        it has run for eight seconds there is a way to leave. Leaving resolves false, though the work may still finish.
      </p>
      <p className={p}>
        The focus goes back to what asked. If the answer removed it, as with the button on a deleted row, the focus goes
        to what held it.
      </p>

      <Blueprint slug="confirm">The question, and the button it grew from.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="confirm" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { confirm, Confirmer } from "anwyn/confirm";
import "anwyn/confirm.css";

// Once, near the root.
<Confirmer />;

if (await confirm({ title: "Delete the loft?", action: "Delete", danger: true })) remove();`}</Code>

      <h2 className={h2}>Options</h2>
      <PropsTable
        rows={[
          { name: "title", type: "string", children: "The question." },
          { name: "text", type: "string", optional: true, children: "What will happen." },
          { name: "action", type: "string", default: '"Confirm"', children: "The button that says yes." },
          { name: "cancel", type: "string", default: '"Cancel"', children: "The button that says no." },
          {
            name: "danger",
            type: "boolean",
            default: "false",
            children: "For what can't be undone. The focus starts on no.",
          },
          { name: "type", type: "string", optional: true, children: "A word to be typed before yes can be pressed." },
          {
            name: "onConfirm",
            type: "() => Promise<unknown>",
            optional: true,
            children: "Run on yes, while the question waits.",
          },
        ]}
      />

      <h2 className={h2}>Confirmer</h2>
      <PropsTable
        rows={[
          {
            name: "labels",
            type: "Partial<ConfirmLabels>",
            optional: true,
            children: "The words it says: action, cancel, type, failed, busy, slow, leave.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the dialog.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-confirm-paper", light: "#ffffff", dark: "#222222", children: "What it is written on." },
          { name: "--anwyn-confirm-ink", light: "#1e1e1e", dark: "#ededed", children: "Words, and yes." },
          { name: "--anwyn-confirm-quiet", light: "#666666", dark: "#a1a1a1", children: "What will happen." },
          {
            name: "--anwyn-confirm-bed",
            light: "#1e1e1e at 6.5%",
            dark: "#ededed at 9%",
            children: "No, and the field.",
          },
          { name: "--anwyn-confirm-danger", light: "#a8452f", dark: "#e08a72", children: "Yes, when dangerous." },
          { name: "--anwyn-confirm-on-danger", light: "#fff", dark: "#1e1e1e", children: "Words on it." },
          { name: "--anwyn-confirm-shade", light: "#181612 at 42%", dark: "#000 at 60%", children: "Behind it." },
          { name: "--anwyn-confirm-width", light: "24rem", dark: "24rem", children: "How wide." },
          { name: "--anwyn-confirm-radius", light: "1.5rem", dark: "1.5rem", children: "Corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A native modal <C>dialog</C> with the role of alert dialog. Escape is no. A press beside it does nothing.
        Buttons that can&apos;t be pressed yet keep the focus and say they are unavailable.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The question is simply there, and simply gone.</p>
    </DocPage>
  );
}
