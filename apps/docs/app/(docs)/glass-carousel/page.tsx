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
import { WalksDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "glass-carousel") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Glass carousel">
        Photographs on an endless strip that bends at both sides, as if it ran behind the rounded edge of thick glass.
        Drag it, throw it, or scroll sideways.
      </DocHeader>

      <WalksDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        In the middle the photographs lie flat and sharp. Towards the sides they grow taller, narrow as they turn away,
        and their colours part a little, as they do in glass.
      </p>
      <p className={p}>
        The strip follows your hand with some weight. Let go and it carries on, slows down and comes to rest with one
        photograph in the middle. After the last comes the first again, so both sides are always full.
      </p>
      <p className={p}>
        Only sideways movement is its own. The page still scrolls under a wheel or a thumb that moves up and down.
      </p>

      <Blueprint slug="glass-carousel">Flat in the middle, and round at the sides.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="glass-carousel" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { GlassCarousel } from "anwyn/glass-carousel";
import "anwyn/glass-carousel.css";

<GlassCarousel
  label="Walks"
  items={[
    { src: "/ridge.jpg", alt: "A road below green cliffs", title: "The ridge", ratio: 1.45 },
    { src: "/burn.jpg", alt: "A waterfall between mossy rocks", title: "The burn" },
    { src: "/stacks.jpg", alt: "Two sea stacks in green water", title: "The stacks" },
  ]}
/>`}</Code>
      <p className={p}>
        All photographs are equally high. <C>ratio</C> is the width divided by the height, and the photograph is cropped
        to fit it. The strip looks best across the full width of a page.
      </p>

      <h3 className={h3}>Links</h3>
      <p className={p}>
        With <C>href</C>, a click opens the page. Without it, a click brings the photograph to the middle. A drag never
        counts as a click.
      </p>
      <Code>{`{ src: "/ridge.jpg", alt: "A road below green cliffs", title: "The ridge", href: "/walks/ridge" }`}</Code>

      <h3 className={h3}>More or less glass</h3>
      <Code>{`<GlassCarousel bend={0.5} label="Walks" items={walks} />`}</Code>

      <h3 className={h3}>Keeping track of it yourself</h3>
      <Code>{`const [walk, setWalk] = useState(0);

<GlassCarousel label="Walks" items={walks} index={walk} onIndexChange={setWalk} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ src, alt, title?, href?, ratio? }[]",
            children: "The pictures, in order. A ratio is 0.8 unless you give one.",
          },
          { name: "label", type: "string", children: "Its name for screen readers." },
          { name: "bend", type: "number", default: "1", children: "How strongly the sides bend: 0 to 2. 0 is flat." },
          {
            name: "defaultIndex",
            type: "number",
            default: "0",
            children: "The picture to start on.",
          },
          {
            name: "index",
            type: "number",
            optional: true,
            children: "The picture in the middle, counting from 0, if you keep track of it yourself.",
          },
          {
            name: "onIndexChange",
            type: "(index: number) => void",
            optional: true,
            children: "Called when another picture is heading for the middle.",
          },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            optional: true,
            children: "Set it for pictures from another site that sends CORS headers.",
          },
          {
            name: "labels",
            type: "{ previous, next, slide }",
            optional: true,
            children: "Words for screen readers. slide is a function of the place and the count.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-glass-height",
            light: "clamp(17rem, 34vw, 30rem)",
            dark: "clamp(17rem, 34vw, 30rem)",
            children: "How high the pictures are in the middle.",
          },
          { name: "--anwyn-glass-gap", light: "1rem", dark: "1rem", children: "Between the pictures." },
          { name: "--anwyn-glass-radius", light: "0.75rem", dark: "0.75rem", children: "Their corners." },
          {
            name: "--anwyn-glass-colour",
            light: "#262421",
            dark: "#eae7df",
            children: "The name, the arrows and the focus ring.",
          },
          {
            name: "--anwyn-glass-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "Behind the arrows, and a picture that hasn't loaded.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a region called a carousel, and each picture is a group named by its place, such as 2 of 6. The real
        pictures and links stay in the page, under the glass: they are what is read out, clicked and found by search
        engines. The arrows are buttons, and say where they have brought you.
      </p>
      <p className={p}>
        Tab goes to the strip, where the left and right arrow keys, Home and End move it, then through the links. The
        one that has the focus comes to the middle.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The strip is flat. It follows your hand exactly, and goes to the next photograph at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The bend is drawn with WebGL 2. Where that is missing, the strip is flat and otherwise the same. Without
        JavaScript it is a row to scroll.
      </p>
      <p className={p}>
        A photograph from another site can only be bent if that site allows it with CORS headers. If it doesn&apos;t,
        the whole strip stays flat and a warning says why while you develop.
      </p>
      <p className={p}>It draws only while something moves and it is in view.</p>
      <PhotoCredits files={["p1018.jpg", "p15.jpg", "p1050.jpg", "p29.jpg", "p10.jpg", "p1043.jpg", "p28.jpg"]} />
    </DocPage>
  );
}
