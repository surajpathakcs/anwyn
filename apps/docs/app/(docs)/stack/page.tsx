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
import { StackDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "stack") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Stack">
        Cards that pile up as you scroll. Each one slides over the last, which steps back and leaves its top edge in
        sight. Scroll down, then back up.
      </DocHeader>

      <StackDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Each card stops near the top of the window. As the next one arrives, the one beneath shrinks and dims a little.
        When the last card has rested, the whole pile leaves together.
      </p>
      <p className={p}>
        Where the browser can tie animations to scrolling, CSS does the moving. Elsewhere a small script draws the same
        picture. A card taller than the window stops by its bottom edge, so you can read it to the end.
      </p>

      <Blueprint slug="stack">The third card coming over the second, which is already over the first.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="stack" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Stack } from "anwyn/stack";
import "anwyn/stack.css";

<Stack>
  <Room name="The Loft" />
  <Room name="The Byre" />
  <Room name="Shore Room" />
</Stack>`}</Code>

      <h3 className={h3}>Under a fixed header, as a list</h3>
      <p className={p}>
        <C>top</C> is where the first card stops. <C>step</C> is how much of each covered card stays in sight.
      </p>
      <Code>{`<Stack as="ol" top="8rem" step="1rem" scale={0.96}>
  {rooms}
</Stack>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", optional: true, children: "One card for each child." },
          { name: "top", type: "string", default: '"6rem"', children: "Where the first card stops." },
          { name: "step", type: "string", default: '"0.75rem"', children: "The edge a covered card shows." },
          { name: "scale", type: "number", default: "0.94", children: "How far back at each card, 0.8 to 1." },
          { name: "gap", type: "string", default: '"2rem"', children: "Space between cards before they meet." },
          { name: "as", type: '"ul" | "ol" | "div"', default: '"div"', children: "The element around the cards." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-stack-ground", light: "#f1eee7", dark: "#262421", children: "Behind a card's content." },
          { name: "--anwyn-stack-colour", light: "#262421", dark: "#eae7df", children: "Its words." },
          { name: "--anwyn-stack-radius", light: "1.5rem", dark: "1.5rem", children: "The corners." },
          { name: "--anwyn-stack-dim", light: "0.07", dark: "0.16", children: "How much darker at each card." },
          { name: "--anwyn-stack-rest", light: "30svh", dark: "30svh", children: "Scrolling the last card rests for." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The cards are read in order, as they are written. With <C>as</C> set to a list, screen readers count them. When
        Tab reaches something in a covered card, the page scrolls back until that card is in sight. When printed, every
        card is laid out in full.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The cards still stop and pile up. Nothing shrinks or dims.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        It works with the page&apos;s own scrolling. An ancestor with <C>overflow: hidden</C> stops cards from sticking;
        use <C>overflow: clip</C> there instead. Up to five cards step down, and a card goes back for the next three.
      </p>
      <PhotoCredits files={["p10.jpg", "p15.jpg", "p1050.jpg", "p1018.jpg"]} />
    </DocPage>
  );
}
