import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { HeadlineDemo, ParagraphDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "headline") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Headline">
        Big words that arrive. Each line rises from behind its own edge, in the order you read it, once.
      </DocHeader>

      <HeadlineDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It finds the lines as they really fall at this width and brings them up one by one. The words are only cut apart
        while they arrive: before and after, it is ordinary text that wraps anew at any width.
      </p>
      <ParagraphDemo />

      <Blueprint slug="headline">A line is hidden behind its own lower edge, then comes up level.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="headline" />
      <Code>{`import { Headline } from "anwyn/headline";
import "anwyn/headline.css";

<Headline as="h1">
  A small house on <em>Skye</em>.
</Headline>`}</Code>

      <h2 className={h2} id="props">
        Props
      </h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactNode",
            children: "The words. Links, <em> and <br> keep working; your own component arrives as one word.",
          },
          { name: "as", type: '"h1" to "h6" | "p" | "div"', default: '"h2"', children: "Which element to render." },
          {
            name: "by",
            type: '"line" | "word" | "letter"',
            default: '"line"',
            children: "What arrives one after another. In joined or spaceless scripts, letter gives words.",
          },
          { name: "effect", type: '"rise" | "blur" | "ink"', default: '"rise"', children: "How each piece arrives." },
          { name: "delay", type: "number", default: "0", children: "Seconds before the first piece." },
          {
            name: "stagger",
            type: "number",
            default: "0.09, 0.04, 0.018",
            children: "Seconds between pieces; the default depends on by.",
          },
          {
            name: "when",
            type: '"view" | "mount"',
            default: '"view"',
            children: "When its top reaches 85% of the window, or at once.",
          },
          {
            name: "replay",
            type: "boolean",
            default: "false",
            children: "Arrive again each time it comes back from below.",
          },
          { name: "onArrive", type: "() => void", optional: true, children: "Called when the last piece is there." },
          { name: "ref", type: "Ref<HTMLElement>", optional: true, children: "The element." },
        ]}
      />
      <p className={p}>All other props go to the element.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        It has no colours or variables of its own: style it as you would any heading, with <C>className</C> or{" "}
        <C>style</C>. It balances its lines and breaks a word only when the word is wider than the line. With{" "}
        <C>by=&quot;letter&quot;</C> kerning and ligatures are off, so nothing moves when the letters join up again.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The server sends the whole text, and it stays plain text until the moment it arrives and again after. Links keep
        their place in the page. Without scripts, or in print, it is simply there; if the script never comes, it shows
        itself after three seconds.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        Nothing is hidden or moved. The words are there, and <C>onArrive</C> is called at once.
      </p>
    </DocPage>
  );
}
