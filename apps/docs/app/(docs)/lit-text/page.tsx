import type { Metadata } from "next";
import { LitText } from "anwyn/lit-text";
import "anwyn/lit-text.css";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { LitTextPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "lit-text") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Lit text">
        Text that lights up word by word as it scrolls past, and dims again when you scroll back. Your text, your
        styles, links and all.
      </DocHeader>

      <div className="min-h-[30vh]" />
      <LitText as="h2" className="mt-10 text-[clamp(1.8rem,4.6vw,3rem)] font-medium leading-[1.12] tracking-tight">
        The difference between something good and something great is attention to detail.
      </LitText>
      <div className="min-h-[40vh]" />

      <Blueprint slug="lit-text">
        One number, p, runs from 0 to 1 as the text crosses the band between <C>start</C> and <C>end</C>. Each
        word&apos;s light is a short ramp of <C>spread</C> words travelling through the text.
      </Blueprint>

      <h2 className={h2}>Playground</h2>
      <LitTextPlayground />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The text has a band on the screen, from <C>start</C> (low) to <C>end</C> (higher up). When the top of the text
        is at the start line, nothing is lit. When its last line reaches the end line, every word is lit.
      </p>
      <p className={p}>
        Between those two moments a soft edge of about <C>spread</C> words moves through the text in reading order.
        Words behind the edge are lit, words ahead of it are dim, and the few in the middle are part-lit.
      </p>
      <p className={p}>
        It is tied to the scroll, not to a timer. The light moves exactly as far as you scroll, so it feels like you are
        doing it. Scroll back and the words sink again.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="lit-text" />
      <Code>{`import { LitText } from "anwyn/lit-text";
import "anwyn/lit-text.css";`}</Code>

      <h2 className={h2}>Usage</h2>
      <Code>{`<LitText as="h2">
  The difference between something good and something great is attention to detail.
</LitText>`}</Code>

      <h3 className={h3}>Links and emphasis</h3>
      <p className={p}>Elements inside keep working. Each word inside them lights on its own.</p>
      <Code>{`<LitText>
  I make <em>small, careful</em> things for the web. <a href="/">See the work.</a>
</LitText>`}</Code>
      <LitText className="mt-6 text-2xl leading-snug">
        I make <em>small, careful</em> things for the web.{" "}
        <a href="#work" className="underline underline-offset-4">
          See the work.
        </a>
      </LitText>

      <h3 className={h3}>Stay lit</h3>
      <Code>{`<LitText once>...</LitText>`}</Code>
      <p className={p}>
        With <C>once</C>, the text stays lit after it first reaches full light, and stops costing anything.
      </p>

      <h3 className={h3}>A wider band</h3>
      <Code>{`<LitText start={0.95} end={0.2}>...</LitText>`}</Code>
      <p className={p}>
        The light starts nearer the bottom edge and finishes nearer the top, so it takes more scrolling.
      </p>

      <h3 className={h3}>Several in a row</h3>
      <p className={p}>Each one follows the scroll on its own.</p>
      <div className="mt-6 space-y-6 text-3xl font-medium tracking-tight">
        <LitText>Slow down.</LitText>
        <LitText>Look closer.</LitText>
        <LitText>Then say it plainly.</LitText>
      </div>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactNode",
            children: "The text. Elements inside keep working; each word lights on its own.",
          },
          {
            name: "as",
            type: '"p" | "h1".."h6" | "div" | "span" | "blockquote"',
            default: '"p"',
            children: "Which element to render.",
          },
          {
            name: "start",
            type: "number",
            default: "0.85",
            children: "Where the first word starts to light, as a fraction of the viewport height from the top.",
          },
          {
            name: "end",
            type: "number",
            default: "0.45",
            children:
              "Where the last line finishes lighting, as a fraction of the viewport height from the top. Lower than start on the screen, so a bigger number.",
          },
          { name: "spread", type: "number", default: "3", children: "How many words are part-lit at once, 1 to 12." },
          { name: "once", type: "boolean", default: "false", children: "Once fully lit, stay lit." },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette the dimmed words use.",
          },
          { name: "ref", type: "Ref<HTMLElement>", optional: true, children: "Ref to the rendered element." },
        ]}
      />
      <p className={p}>
        All other props go to the element. Colour, font and size are the element&apos;s own: style it as you would any
        paragraph. <C>start</C> and <C>end</C> are clamped to -1 to 2; if <C>start</C> is not bigger than <C>end</C>{" "}
        they are swapped.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[{ name: "--anwyn-lit-dim", light: "0.16", dark: "0.22", children: "Opacity of words not yet lit." }]}
      />
      <p className={p}>
        The root also carries <C>data-anwyn-state</C>: <C>idle</C>, <C>live</C>, <C>done</C> (with <C>once</C>) or{" "}
        <C>still</C> (reduced motion).
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The text is one ordinary element with its words in spans. Screen readers read it as written, links and emphasis
        included. There is no duplicate copy, no label and no hidden text; opacity never hides anything from assistive
        technology. Links inside are ordinary links.
      </p>
      <p className={p}>
        Some screen readers on iOS may pause between words when moving by line inside heavily split text. There is no
        ARIA fix that does not break links, so keep Lit text to headlines and short passages.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        With reduced motion on, the text simply appears fully lit, as normal text in its own colour. Nothing is tied to
        the scroll. Without scripts it is shown lit too.
      </p>

      <h2 className={h2}>Notes</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-foreground/85">
        <li>Languages written without spaces light phrase by phrase.</li>
        <li>Components inside light as one word.</li>
        <li>Text that is off screen costs nothing. Near the screen it costs one measurement per scroll frame.</li>
      </ul>
    </DocPage>
  );
}
