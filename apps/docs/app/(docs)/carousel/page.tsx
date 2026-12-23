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
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { RoomsDemo, WalksDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "carousel") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Carousel">
        Slides on a rail with weight. Swipe it, or drag it with a mouse and throw it: it settles softly on the nearest
        one.
      </DocHeader>

      <RoomsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The rail scrolls the way the browser scrolls, so fingers, trackpads and keys work as you expect. A mouse can
        also drag it. Let go and it keeps some of your speed, then comes to rest on a slide. A drag never follows a
        link.
      </p>
      <p className={p}>
        Where the browser can, slides away from the middle sit a little smaller and their contents lag behind. The marks
        stretch from one to the next as you scroll.
      </p>

      <Blueprint slug="carousel">One slide in the middle, its neighbours a little smaller.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="carousel" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Carousel } from "anwyn/carousel";
import "anwyn/carousel.css";

<Carousel label="Rooms">
  <img src="/loft.jpg" alt="The Loft" />
  <img src="/stable.jpg" alt="The Stable" />
</Carousel>`}</Code>

      <p className={p}>
        Each child is a slide. With <C>align=&quot;start&quot;</C> and a small <C>size</C> it makes a row of cards.
      </p>
      <Code>{`<Carousel label="Walks" align="start" size="11rem" gap="0.75rem">
  {walks}
</Carousel>`}</Code>
      <WalksDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "Its name for screen readers." },
          { name: "children", type: "ReactNode", optional: true, children: "The slides, one each." },
          { name: "size", type: "string", default: '"min(78%, 28rem)"', children: "A slide's width." },
          { name: "gap", type: "string", default: '"1rem"', children: "The space between slides." },
          { name: "align", type: '"start" | "center"', default: '"center"', children: "Where a slide rests." },
          {
            name: "index",
            type: "number",
            optional: true,
            children: "The current slide from 0, if you keep track of it.",
          },
          { name: "defaultIndex", type: "number", default: "0", children: "The slide to start on." },
          {
            name: "onIndexChange",
            type: "(index: number) => void",
            optional: true,
            children: "Called when the rail comes to another slide.",
          },
          {
            name: "labels",
            type: "{ previous?, next?, slide?: (n, of) => string }",
            optional: true,
            children: 'Words for screen readers. "Previous", "Next" and "2 of 6" unless you say otherwise.',
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element, and so do className, style and ref.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-carousel-colour", light: "#262421", dark: "#eae7df", children: "Marks and arrows." },
          {
            name: "--anwyn-carousel-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "Behind the arrows.",
          },
          {
            name: "--anwyn-carousel-size",
            light: "min(78%, 28rem)",
            dark: "min(78%, 28rem)",
            children: "A slide's width. The size prop sets it.",
          },
          { name: "--anwyn-carousel-gap", light: "1rem", dark: "1rem", children: "Between slides. The gap prop." },
          {
            name: "--anwyn-carousel-fade",
            light: "1.5rem",
            dark: "1.5rem",
            children: "How far the ends fade when slides rest in the middle.",
          },
        ]}
      />
      <p className={p}>The controls are sized in em, so the font size scales them.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a region called a carousel, and each slide is a group named by its place, such as 2 of 6. The arrow keys
        scroll the rail when it has the focus. The marks and arrows are buttons. Slides less than half in view are
        inert, so Tab does not wander off screen.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Slides change at once, a thrown rail does not glide, and there is no depth.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>Without JavaScript the rail still scrolls and snaps, and the controls are left out.</p>
      <PhotoCredits files={["p1018.jpg", "p10.jpg", "p28.jpg", "p15.jpg", "p1015.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
