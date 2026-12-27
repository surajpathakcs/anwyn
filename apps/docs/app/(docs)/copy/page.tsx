import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { KeysDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "copy") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Copy button">
        A button that copies, and shows that it has. The two sheets slide together into a tick, and nothing changes
        width.
      </DocHeader>

      <KeysDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        With <C>showValue</C> the value stands beside the button. When there isn&apos;t room, the start gives way and
        the end stays, and what gets copied is always all of it.
      </p>
      <p className={p}>
        <C>value</C> may be a function, and may return a promise: a key that is only made when asked for. It has ten
        seconds.
      </p>
      <p className={p}>
        On a page without the clipboard, it copies the older way. If the browser won&apos;t at all, the text is laid out
        already selected, and it says so.
      </p>

      <Blueprint slug="copy">Two sheets, and the tick they become.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="copy" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Copy } from "anwyn/copy";
import "anwyn/copy.css";

<Copy value="https://house.example/loft" showValue />
<Copy value={async () => (await createInvite()).url}>Copy invitation</Copy>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "value",
            type: "string | (() => string | Promise<string>)",
            children: "What to copy, or how to get it.",
          },
          {
            name: "children",
            type: "ReactNode",
            optional: true,
            children: "The button's words. Without them, the picture alone.",
          },
          {
            name: "showValue",
            type: "boolean",
            default: "false",
            children: "Shows the value beside the button, if it is a string.",
          },
          {
            name: "labels",
            type: "Partial<CopyLabels>",
            optional: true,
            children: "The words it says: copy, copied, failed, missing.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-copy-color", light: "#262421", dark: "#eae7df", children: "Words and sheets." },
          { name: "--anwyn-copy-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Behind the value." },
          { name: "--anwyn-copy-paper", light: "#fdfcfa", dark: "#2a2926", children: "The front sheet, and panel." },
          { name: "--anwyn-copy-success", light: "#3f6b4f", dark: "#8fbf9c", children: "The tick." },
          { name: "--anwyn-copy-error", light: "#a8452f", dark: "#e08a72", children: "What went wrong." },
          { name: "--anwyn-copy-radius", light: "0.875em", dark: "0.875em", children: "Corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A real button. That it copied is announced. Escape closes the selected text, and the focus goes back to the
        button.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The tick takes the place of the sheets at once.</p>
    </DocPage>
  );
}
