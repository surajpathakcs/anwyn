import type { Metadata } from "next";
import { Dust } from "anwyn/dust";
import "anwyn/dust.css";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PhotoCredits,
  PropsTable,
  Table,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { DustPlayground } from "./playground";

export const metadata: Metadata = {
  title: "Dust",
  description: "A picture made of small squares. Move over it and they blow aside like dust.",
};

const river = "Granite cliffs above a still river lined with pines";
const falls = "A thin waterfall in a mossy gorge, slate stones in front";

export default function DustPage() {
  return (
    <DocPage>
      <DocHeader name="Dust">
        A picture made of small squares. Move your pointer across it and they blow aside like dust, then drift back.
        Click it to scatter the whole picture.
      </DocHeader>

      <DustPlayground />

      <Blueprint slug="dust">
        Each square takes the average colour of its cell. Inside the pointer&apos;s radius it&apos;s pushed away; a
        spring pulls it home and the air slows it.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The picture is cut into a grid of small squares, and each square is given the average colour of the part of the
        picture under it. At rest, with a hairline gap between them, it reads as a photograph laid as a mosaic.
      </p>
      <p className={p}>
        Squares near the pointer are pushed away from it, with a ragged edge and a little sideways tumble, and shrink as
        they fly. A spring pulls each one home and the air slows it, so they drift back and settle one by one.
      </p>
      <p className={p}>
        A click or tap scatters every square outward from that point. They hang for a breath, then gather back at
        different moments. The first time the picture comes into view it gathers in from a loose cloud the same way.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="dust" />
      <Code>{`import "anwyn/dust.css";`}</Code>
      <p className={p}>Anwyn needs React 19 or later.</p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Dust } from "anwyn/dust";
import "anwyn/dust.css";

export default function Hero() {
  return (
    <Dust
      src="/river.jpg"
      width={900}
      height={1100}
      alt="Granite cliffs above a still river lined with pines"
      className="w-full max-w-sm"
    />
  );
}
`}</Code>

      <h3 className={h3}>Cropped to a shape</h3>
      <p className={p}>
        Give it a height or an aspect ratio and the picture crops to fit. <C>focus</C> chooses which part stays in view.
      </p>
      <Code>{`<Dust src="/falls.jpg" alt="..." focus={[0.5, 0.3]} className="aspect-[16/9] w-full" />`}</Code>
      <Dust src="/samples/p15.jpg" alt={falls} focus={[0.5, 0.3]} className="mt-6 aspect-[16/9] w-full" />

      <h3 className={h3}>Coarser squares</h3>
      <Code>{`<Dust src="/river.jpg" alt="..." cell={10} gap={2} />`}</Code>
      <Dust
        src="/samples/p1043.jpg"
        alt={river}
        cell={10}
        gap={2}
        className="mx-auto mt-6 aspect-[4/3] w-full max-w-[22rem]"
      />

      <h2 className={h2}>Props</h2>
      <p className={p}>
        It also takes every prop of a <C>div</C>. They go on the root, and <C>ref</C> points at it.
      </p>
      <PropsTable
        rows={[
          {
            name: "src",
            type: "string",
            children: (
              <>
                The picture. Any URL an <C>img</C> can load. Cross-origin images need CORS (see <C>crossOrigin</C>).
              </>
            ),
          },
          {
            name: "alt",
            type: "string",
            children: (
              <>
                Describes the picture for screen readers. Use <C>&quot;&quot;</C> only if it&apos;s purely decorative.
              </>
            ),
          },
          {
            name: "srcSet",
            type: "string",
            default: "none",
            children: (
              <>
                Passed to the <C>img</C>: lets the browser pick a resolution.
              </>
            ),
          },
          {
            name: "sizes",
            type: "string",
            default: "none",
            children: (
              <>
                Passed to the <C>img</C>, with <C>srcSet</C>.
              </>
            ),
          },
          {
            name: "width",
            type: "number",
            default: "none",
            children: (
              <>
                The picture&apos;s intrinsic width in px, as on <C>img</C>. With <C>height</C>, reserves its space
                before it loads.
              </>
            ),
          },
          {
            name: "height",
            type: "number",
            default: "none",
            children: (
              <>
                The picture&apos;s intrinsic height in px, as on <C>img</C>.
              </>
            ),
          },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            default: "none",
            children: (
              <>
                Passed to the <C>img</C>. Needed for images on another origin, which must also send CORS headers.
              </>
            ),
          },
          {
            name: "loading",
            type: '"lazy" | "eager"',
            default: '"lazy"',
            children: (
              <>
                Passed to the <C>img</C>.
              </>
            ),
          },
          {
            name: "cell",
            type: "number",
            default: "6",
            children: (
              <>
                Size of each square, in CSS pixels, 3 to 24. Grows automatically if the picture would need more than
                40,000 squares.
              </>
            ),
          },
          {
            name: "gap",
            type: "number",
            default: "1",
            children: (
              <>
                Space between squares at rest, in CSS pixels, 0 to half of <C>cell</C>.
              </>
            ),
          },
          {
            name: "focus",
            type: "readonly [number, number]",
            default: "[0.5, 0.5]",
            children: (
              <>
                Which part of the picture stays in view when it&apos;s cropped to fit, as [x, y] from 0 to 1 (like{" "}
                <C>object-position</C>).
              </>
            ),
          },
          {
            name: "touch",
            type: '"scroll" | "blow"',
            default: '"scroll"',
            children: (
              <>
                What a swipe on the picture does on touch screens. <C>&quot;scroll&quot;</C>: vertical swipes scroll the
                page, sideways drags blow the dust. <C>&quot;blow&quot;</C>: every drag blows the dust and the page
                doesn&apos;t scroll from it.
              </>
            ),
          },
          {
            name: "gatherOnEnter",
            type: "boolean",
            default: "true",
            children: <>Whether the picture gathers in from a loose cloud the first time it comes into view.</>,
          },
          {
            name: "scatterLabel",
            type: "string",
            default: '"Scatter the picture"',
            children: <>Accessible name of the scatter button.</>,
          },
          {
            name: "onScatter",
            type: "() => void",
            default: "none",
            children: <>Called when the picture is scattered (by click, tap or keyboard).</>,
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-dust-spill",
            light: "64px",
            children: (
              <>
                How far past the picture&apos;s edges blown dust stays visible. Must be in px. The canvas overflows the
                picture by this much, so near the edge of a narrow screen give a parent <C>overflow-x: clip</C>.
              </>
            ),
          },
          { name: "--anwyn-dust-ring", light: "currentColor", children: <>Focus ring colour.</> },
          {
            name: "--anwyn-dust-focus",
            light: "50% 50%",
            children: (
              <>
                Set from the <C>focus</C> prop; don&apos;t set it directly.
              </>
            ),
          },
        ]}
      />
      <p className={p}>
        Size it like an image: it fills the width it&apos;s given at the picture&apos;s own aspect ratio, or set a
        height or aspect ratio and it crops to fit (cover).
      </p>
      <p className={p}>
        There is no <C>theme</C> prop: the picture brings its own colours, and the focus ring follows your text colour.
        The root also carries <C>data-anwyn-state</C>: <C>loading</C>, <C>ready</C>, <C>still</C>, <C>fallback</C> or{" "}
        <C>error</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The <C>img</C> stays in the accessibility tree and is read with its <C>alt</C>; only its opacity changes once
        the canvas has drawn. The canvas is hidden. A button over the picture is read as &ldquo;Scatter the picture,
        button&rdquo; (or your <C>scatterLabel</C>), and nothing is announced when it scatters.
      </p>
      <Table
        head={["Input", "Result"]}
        rows={[
          ["Mouse moves over the picture", "Squares near the pointer blow aside and drift home."],
          [
            "Touch drag",
            'Sideways drags blow dust; a vertical swipe scrolls the page. With touch="blow" every drag blows dust.',
          ],
          ["Click or tap", "Scatter from that point, then gather back."],
          ["Tab", "Focuses the scatter button, with a ring around the picture."],
          ["Enter or Space", "Scatter from the centre."],
        ]}
      />

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        With reduced motion on, the picture is drawn once as the resting mosaic: every square in place with its hairline
        gap. There is no gather-in, no response to the pointer and no button, and the state is <C>still</C>. Turning the
        setting on while dust is flying lands every square home on the next frame.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Images from another origin need CORS. Serve them with an <C>Access-Control-Allow-Origin</C> header and pass{" "}
        <C>crossOrigin=&quot;anonymous&quot;</C>, or host them on the same origin. Without it the browser won&apos;t let
        Dust read the picture&apos;s pixels, so it shows the plain image (state <C>fallback</C>) and warns once in
        development.
      </p>
      <p className={p}>
        The squares are drawn with <C>ImageData</C> into a canvas the size of the picture plus its spill; only the area
        that moved is repainted. The loop sleeps when nothing moves, and pauses offscreen and in a hidden tab.
      </p>

      <PhotoCredits files={["p1043.jpg", "p15.jpg"]} />
    </DocPage>
  );
}
