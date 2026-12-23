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
import { BentoDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "bento") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Bento">
        Cards of different sizes under one light. Move slowly across the gaps between them, then press a photograph.
      </DocHeader>

      <BentoDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The light belongs to the grid, not to a card, so it runs along one edge and on to the next as you cross. A card
        with more to read opens out of its own place, and goes back into it. Turn round halfway and it follows.
      </p>
      <p className={p}>
        Anything can live in a card. The counter, the sundial and the rose above are other pieces of Anwyn.
      </p>

      <Blueprint slug="bento">Where four cards meet, all four edges are lit by the same light.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="bento" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Bento, BentoCard } from "anwyn/bento";
import "anwyn/bento.css";

<Bento>
  <BentoCard size="large" over title="Lysefjord" text="Norway, from the ledge" detail={<Story />}>
    <img src="/fjord.jpg" alt="" />
  </BentoCard>
  <BentoCard size="tall" over title="Cold water">
    <img src="/falls.jpg" alt="" />
  </BentoCard>
  <BentoCard title="Metres down" text="To the water">604</BentoCard>
  <BentoCard title="No signal." text="You'll be fine." />
</Bento>`}</Code>

      <h3 className={h3}>Sizes</h3>
      <p className={p}>
        <C>small</C> is one cell, <C>wide</C> two across, <C>tall</C> two down and <C>large</C> two by two. The grid has
        four columns, or two where it&apos;s narrow, and smaller cards move up to fill gaps. If the order matters,
        choose sizes that leave none.
      </p>

      <h3 className={h3}>Words over a picture</h3>
      <p className={p}>
        <C>over</C> lays the words on the picture in white, with a soft shade beneath so they stay readable. An image
        should fill its card: <C>width: 100%</C>, <C>height: 100%</C> and <C>object-fit: cover</C>.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "title", type: "string", children: "The card's heading." },
          { name: "text", type: "ReactNode", optional: true, children: "A line under the heading." },
          { name: "children", type: "ReactNode", optional: true, children: "What fills the card." },
          {
            name: "size",
            type: '"small" | "wide" | "tall" | "large"',
            default: '"small"',
            children: "How much room it takes.",
          },
          { name: "over", type: "boolean", default: "false", children: "Put the words over the picture, in white." },
          {
            name: "detail",
            type: "ReactNode",
            optional: true,
            children: "More to read. Giving it lets the card open.",
          },
          { name: "closeLabel", type: "string", default: '"Close"', children: "The close button's name." },
        ]}
      />
      <p className={p}>
        Those are for <C>BentoCard</C>. <C>Bento</C> takes <C>theme</C>. Both pass other props to their element.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-bento-row", light: "12.5rem", dark: "12.5rem", children: "The height of a row." },
          { name: "--anwyn-bento-gap", light: "0.75rem", dark: "0.75rem", children: "The space between cards." },
          { name: "--anwyn-bento-radius", light: "1.5rem", dark: "1.5rem", children: "Their corners." },
          { name: "--anwyn-bento-card", light: "#f1efeb", dark: "#1a1a18", children: "A card." },
          { name: "--anwyn-bento-ink", light: "#1f1e1b", dark: "#ecebe8", children: "Its heading." },
          { name: "--anwyn-bento-quiet", light: "#67635b", dark: "#a19e96", children: "Its other words." },
          { name: "--anwyn-bento-light", light: "#3c321e at 50%", dark: "#fff8e6 at 75%", children: "The light." },
        ]}
      />
      <p className={p}>Set them on the grid, or on one card to give it a colour of its own.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a list of headed cards. A card that opens holds one button, named by its heading, and the opened card
        is a modal dialog: the focus moves in, stays in, and comes back to the card. Escape and a press outside close
        it.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Cards open and close at once, and pictures don&apos;t grow under the mouse.</p>
      <PhotoCredits files={["p1015.jpg", "p15.jpg", "p1018.jpg"]} />
    </DocPage>
  );
}
