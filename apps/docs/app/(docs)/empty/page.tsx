import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { PicturesDemo, SearchDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "empty") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Empty state">An empty place that shows what will be there. Search for something.</DocHeader>

      <SearchDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A small drawing of what&apos;s to come, a few words, and the way to fill it. The parts settle once as they come
        in. When the title changes, from “No stays yet” to “Nothing for ‘loft’”, the new words come in where the old
        ones were, and your button stays put.
      </p>
      <PicturesDemo />

      <Blueprint slug="empty">The shape of what isn&apos;t there yet, and one way out.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="empty" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Empty } from "anwyn/empty";
import "anwyn/empty.css";

<Empty
  picture="search"
  live
  title={\`Nothing for “\${word}”\`}
  action={<button type="button" onClick={clear}>Show everything</button>}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "title", type: "ReactNode", children: "What isn't here." },
          { name: "text", type: "ReactNode", optional: true, children: "Why, or what to do." },
          { name: "action", type: "ReactNode", optional: true, children: "The way out. A plain button is dressed." },
          {
            name: "picture",
            type: '"list" | "photos" | "messages" | "search" | "chart" | ReactElement',
            default: '"list"',
            children: "A drawing, your own, or null for none.",
          },
          { name: "live", type: "boolean", default: "false", children: "It replaced results: say so aloud." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-empty-colour", light: "#262421", dark: "#eae7df", children: "The title and the button." },
          { name: "--anwyn-empty-muted", light: "#67635a", dark: "#a7a296", children: "The line under it." },
          { name: "--anwyn-empty-ink", light: "#8d887c", dark: "#827e73", children: "The drawing's lines." },
          { name: "--anwyn-empty-card", light: "#fbfaf6", dark: "#252421", children: "The drawing's paper." },
          { name: "--anwyn-empty-accent", light: "#5d8a69", dark: "#8fbf9c", children: "Its one colour." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The drawing is hidden from screen readers; the words say it. With <C>live</C> they&apos;re read out when it
        appears and when they change. Leave it off for a place that was empty when the page came.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Everything is simply there.</p>
    </DocPage>
  );
}
