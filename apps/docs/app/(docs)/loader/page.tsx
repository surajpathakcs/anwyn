import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { KindsDemo, WaitDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "loader") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Loader">Waiting that knows how long it has been, and says so.</DocHeader>

      <WaitDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        For the first <C>after</C> milliseconds nothing is seen, so quick work never flashes; its room is kept, so
        nothing moves when it comes. If the wait goes on, each of the <C>late</C> words takes the last one&apos;s place.
        The motion is CSS only.
      </p>
      <KindsDemo />

      <Blueprint slug="loader">Unseen, then moving, then saying why it&apos;s still here.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="loader" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Loader } from "anwyn/loader";
import "anwyn/loader.css";

{busy ? (
  <Loader kind="leaf" label="Looking for free nights"
    late={[{ after: 4000, text: "Still working…" }]} />
) : (
  results
)}`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "kind",
            type: '"ring" | "dots" | "leaf" | "line"',
            default: '"ring"',
            children: "What it looks like.",
          },
          {
            name: "size",
            type: "number",
            default: "32",
            children: "The mark's height in px. A line is six times as wide.",
          },
          { name: "label", type: "string", default: '"Loading"', children: "What screen readers hear." },
          { name: "after", type: "number", default: "300", children: "Milliseconds before it's seen." },
          {
            name: "late",
            type: "{ after: number; text: ReactNode }[]",
            optional: true,
            children: "What to say as the wait goes on, counted from the start.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-loader-colour",
            light: "currentColor",
            dark: "currentColor",
            children: "The mark. A leaf is green.",
          },
          { name: "--anwyn-loader-muted", light: "#67635a", dark: "#a7a296", children: "The words." },
          { name: "--anwyn-loader-size", light: "32px", dark: "32px", children: "As the size prop." },
          { name: "--anwyn-loader-time", light: "1.4s", dark: "1.4s", children: "One round. A leaf takes 1.8s." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a status: the label is read out when it appears, and each later word as it comes. Put it where the
        results will be, and take it away when they&apos;re there.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing turns or travels. The mark fades slowly in place, so it can be told from a picture.</p>
    </DocPage>
  );
}
