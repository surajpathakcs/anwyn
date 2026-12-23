import type { Metadata } from "next";
import { LiquidButton } from "anwyn/button";
import "anwyn/button.css";
import { Liquid } from "anwyn/liquid";
import "anwyn/liquid.css";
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

const piece = pieces.find((x) => x.slug === "liquid") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Liquid">
        A hero you can put your hand in. Its big words smear under the pointer and flow back, while everything you put
        on top stays sharp.
      </DocHeader>

      <Liquid
        as="h2"
        text={"Slow\nwater"}
        className="mt-12 max-sm:min-h-[30rem] rounded-3xl [--anwyn-liquid-ink:#f7ead6] [--anwyn-liquid-paper:#c4502e]"
      >
        <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-10">
          <p className="max-w-64 text-pretty">Six rooms above a loch, and nothing at all to do.</p>
          <LiquidButton href="#usage" className="text-lg [--anwyn-button-colour:#f7ead6] [--anwyn-button-ink:#5c2212]">
            Come on in
          </LiquidButton>
        </div>
      </Liquid>

      <Blueprint slug="liquid">
        Behind the words is a sheet of points. Your hand drags the ones it passes, they drag their neighbours, and
        everything is drawn gently home.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Your words are measured to fill the width, then drawn by the graphics card in your page&apos;s own typeface. A
        slow hand leaves a dent and a quick one leaves a long smear. Press, and it opens away from your finger. The
        first time it comes into view, something unseen passes through it once, to show what it&apos;s made of.
      </p>
      <p className={p}>
        The words are still a real heading. They can be selected, found, translated and read out, and search engines see
        them. When nothing moves, nothing is drawn.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="liquid" />
      <Code>{`import { Liquid } from "anwyn/liquid";
import "anwyn/liquid.css";`}</Code>

      <h2 className={h2} id="usage">
        Usage
      </h2>
      <Code>{`<Liquid text={"Slow\\nwater"}>
  <p>Six rooms above a loch, and nothing at all to do.</p>
  <a href="/visit">Come on in</a>
</Liquid>`}</Code>
      <p className={p}>
        A line break in <C>text</C> starts a new line. The longest line decides the size, so two or three short words
        make the biggest hero.
      </p>

      <h3 className={h3}>With a picture</h3>
      <p className={p}>
        Give it a <C>src</C> and the picture bends along with the words. Choose a calm one, so they stay easy to read.
      </p>
      <Code>{`<Liquid text="Far away" src="/hills.jpg" />`}</Code>
      <Liquid as="h3" text="Far away" src="/samples/p1018.jpg" className="mt-6 min-h-[28rem] rounded-3xl" />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "text", type: "string", children: "The big words. A line break starts a new line." },
          { name: "as", type: '"h1" | "h2" | "h3" | "p"', default: '"h1"', children: "The heading they are." },
          {
            name: "src",
            type: "string",
            optional: true,
            children: "A picture beneath the words. It has to be from your own site, or served with CORS.",
          },
          { name: "strength", type: "number", default: "1", children: "How far it gives under the pointer, 0 to 2." },
          {
            name: "children",
            type: "ReactNode",
            optional: true,
            children: "What lies on top and stays sharp: your navigation, a line of text, a button.",
          },
        ]}
      />
      <p className={p}>
        Everything else goes to the root <C>&lt;section&gt;</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-liquid-paper", light: "#2f4a3c", children: "The colour behind the words." },
          { name: "--anwyn-liquid-ink", light: "#f3ecd9", children: "The colour of the words, and of what's on top." },
          { name: "--anwyn-liquid-pad", light: "1.5rem", children: "The space round the edge." },
        ]}
      />
      <p className={p}>
        The height, typeface, weight and corners are ordinary styles. Set them with a class: the words are drawn as the
        browser lays them out.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Screen readers hear a heading, then what lies on top. The canvas is hidden from them. On touch screens an up or
        down swipe still scrolls the page. The picture counts as decoration, so say anything it shows in words.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>With reduced motion on, it&apos;s the same hero, printed instead of poured. Nothing moves.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        It needs WebGL 2, which every current browser has. Without it, or if the graphics card gives up, the plain
        heading is shown.
      </p>

      <PhotoCredits files={["p1018.jpg"]} />
    </DocPage>
  );
}
