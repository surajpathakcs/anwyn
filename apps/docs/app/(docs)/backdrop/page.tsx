import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PropsTable,
  Table,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BackdropDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "backdrop") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Backdrop">
        Weather for a page: a few quiet skies and surfaces that move as slowly as the real ones, and keep out of the way
        of your words.
      </DocHeader>

      <BackdropDemo />

      <Blueprint slug="backdrop">
        A branch is a bent stem with leaves on either side. The further it is from the wall, the softer its shadow, as
        with real ones.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Use it behind the first heading of a page, a sign-in form or the end of a story. It takes the size you give it,
        and lays your content over a drawing.
      </p>
      <Table
        head={["Kind", "What it is"]}
        rows={[
          [<C key="k">dawn</C>, "Low sun and long thin clouds."],
          [<C key="k">mist</C>, "Hills one behind the other. The hills stay; the mist goes through the valleys."],
          [<C key="k">leaves</C>, "Sunlight through branches on a wall, with a little wind now and then."],
          [<C key="k">water</C>, "The net of light on the bottom of clear, shallow water."],
          [<C key="k">paper</C>, "Cut sheets lying on each other, under a lamp that goes slowly to and fro."],
          [<C key="k">stars</C>, "The Milky Way. Night in either theme, so its text is light in both."],
        ]}
      />

      <h2 className={h2}>Install</h2>
      <Install slug="backdrop" />
      <Code>{`import "anwyn/backdrop.css";`}</Code>
      <p className={p}>Anwyn needs React 19 or later.</p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Backdrop } from "anwyn/backdrop";
import "anwyn/backdrop.css";

<Backdrop kind="leaves" className="grid min-h-96 place-items-center">
  <h1>Stay a little longer</h1>
</Backdrop>
`}</Code>
      <h3 className={h3}>In your own colours</h3>
      <Code>{`<Backdrop kind="mist" colours={["#eef0ea", "#e6e9e2", "#5b6b52", "#fdf3df"]} />`}</Code>
      <Table
        head={["Kind", "Its four colours, in order"]}
        rows={[
          [<C key="k">dawn</C>, "High sky, low sky, the light at the horizon, clouds"],
          [<C key="k">mist</C>, "Sky, mist, the nearest hill, the light"],
          [
            <C key="k">leaves</C>,
            "Wall in the sun, wall in the shade, the glow at a shadow's edge, light through a leaf",
          ],
          [<C key="k">water</C>, "Shallow water, deeper water, the light, sand"],
          [<C key="k">paper</C>, "Paper, its shade, its light, the fibres in it"],
          [<C key="k">stars</C>, "Sky overhead, sky near the ground, stars, the Milky Way"],
        ]}
      />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", optional: true, children: "Lies over it." },
          {
            name: "kind",
            type: '"dawn" | "mist" | "leaves" | "water" | "paper" | "stars"',
            default: '"dawn"',
            children: "Which weather.",
          },
          {
            name: "colours",
            type: "string[]",
            optional: true,
            children: "Up to four, in any form CSS knows. Each one you leave out is the kind's own.",
          },
          {
            name: "pace",
            type: "number",
            default: "1",
            children: "How fast it goes. 0 holds it still, 6 is the most.",
          },
          { name: "strength", type: "number", default: "1", children: "How much of it there is, from 0 to 1." },
          { name: "seed", type: "number", default: "1", children: "Another number, another picture of the same kind." },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Auto follows your site's own switch, or else the visitor's system.",
          },
        ]}
      />
      <p className={p}>
        Everything else (<C>className</C>, <C>style</C>, <C>ref</C>, event handlers) goes to the root <C>&lt;div&gt;</C>
        . A layout class there, like a grid that centres, places your content as one block.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-backdrop-ink",
            light: "#262a2b",
            dark: "#f3f0ea",
            children: "Your text, until you colour it.",
          },
          { name: "--anwyn-backdrop-1", light: "per kind", children: "The same as the first of colours, and so on." },
          { name: "--anwyn-backdrop-2", light: "per kind", children: "The second." },
          { name: "--anwyn-backdrop-3", light: "per kind", children: "The third." },
          { name: "--anwyn-backdrop-4", light: "per kind", children: "The fourth." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The drawing knows where your text is and what colours it has, and hears when a class or a style changes them.
        Behind it, it keeps at least 4.5 to 1 to each solid colour, fading back to itself further out. No ground can do
        that for dark and light text at once: then it goes by what covers more, and says so while you develop. Text on a
        background of its own, like a button&apos;s, isn&apos;t counted. The 4.5 to 1 is measured, pixel by pixel, for
        each kind in both themes and with colours chosen to work against it. The still picture before the drawing
        isn&apos;t held to it: with <C>colours</C> of your own, check that your text reads on the first two.
      </p>
      <p className={p}>
        It&apos;s decoration, so screen readers aren&apos;t told of it. It moves for as long as it&apos;s seen: give
        people a way to stop it, as WCAG asks, by setting <C>pace</C> to 0.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>One picture is drawn, and it stays as it is.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The server sends a still picture in the same colours, with the same branches and hills in the same places. The
        drawing comes up over it. Without WebGL the still picture stays.
      </p>
      <p className={p}>
        All the backdrops on a page share one WebGL context. Each kind is a small file of its own, loaded when it&apos;s
        first used. It draws thirty times a second at most and no sharper than the kind needs; if frames come late, it
        draws less sharp, and then less often. Out of view, in a hidden tab or at pace 0 it does nothing.
      </p>
    </DocPage>
  );
}
