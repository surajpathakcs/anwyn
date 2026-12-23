import type { Metadata } from "next";
import { Pond } from "anwyn/pond";
import "anwyn/pond.css";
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
import { pieces } from "@/content/pieces";
import { PondPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "pond") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Pond">
        A photo under still water. Move your pointer across it to leave a wake of ripples, or click to drop a stone. Now
        and then something small lands on the water by itself.
      </DocHeader>

      <PondPlayground />

      <Blueprint slug="pond">
        The water is a grid of heights. Each ripple&apos;s slope bends the picture underneath by up to 18px and catches
        the light where it faces it.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The water is a grid of heights, one cell for every few pixels. Each step, every cell looks at its four
        neighbours and moves toward their average, a little less than it did the step before. That one rule is the wave
        equation: a dimple spreads out as a ring, rings pass through each other, and everything fades.
      </p>
      <p className={p}>
        The slope of the surface is what you see. Where the water tilts, the picture underneath is pulled sideways by up
        to 18 CSS pixels. Where a crest faces the light, up and to the left, it catches a soft highlight, and the far
        side of a ripple is shaded a little. At rest the water is flat and the picture is shown as it is, with a whisper
        of tint.
      </p>
      <p className={p}>
        The edges are open water. The cells near the frame soak up waves instead of sending them back, so the photo
        feels like a window onto a larger pond.
      </p>
      <p className={p}>
        Give it children instead of a picture and it works over live content. The water can&apos;t bend live content, so
        there it draws only the light and shading on the ripples. Your content stays sharp and usable.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="pond" />
      <Code>{`import "anwyn/pond.css";`}</Code>
      <p className={p}>Anwyn needs React 19 or later.</p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Pond } from "anwyn/pond";
import "anwyn/pond.css";

<Pond
  src="/photo.jpg"
  alt="A thin waterfall in a mossy gorge"
  width={900}
  height={1100}
  className="aspect-[4/5] w-full max-w-sm rounded-xl"
/>
`}</Code>
      <p className={p}>
        The pond fills the box it is given. Set the size with a class or a style, or pass <C>width</C> and <C>height</C>{" "}
        so the space is reserved before the picture loads. A different shape from the picture crops it like{" "}
        <C>object-fit: cover</C>; <C>focus</C> picks the part that stays in view.
      </p>

      <h3 className={h3}>Over content</h3>
      <Code>{`
<Pond className="rounded-xl p-10">
  <h3>Still water</h3>
  <p>Anything you put here stays sharp and clickable. The water adds only light.</p>
</Pond>
`}</Code>
      <Pond className="mt-6 rounded-xl bg-code p-10">
        <h3 className="text-lg font-medium tracking-tight">Still water</h3>
        <p className="mt-2 leading-7 text-foreground/85">
          Anything you put here stays sharp and{" "}
          <a className="underline underline-offset-2" href="#usage">
            clickable
          </a>
          . The water adds only light.
        </p>
      </Pond>

      <h3 className={h3}>Without drops of its own</h3>
      <Code>{`<Pond src="/photo.jpg" alt="..." ambient={false} />`}</Code>
      <p className={p}>
        The water then stays flat until someone touches it, and the page does no work at all while it is calm.
      </p>

      <h3 className={h3}>Gentler bending</h3>
      <Code>{`<Pond src="/photo.jpg" alt="..." strength={0.6} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "src",
            type: "string",
            optional: true,
            children: (
              <>
                The picture under the water. Leave it out and pass <C>children</C> instead.
              </>
            ),
          },
          {
            name: "alt",
            type: "string",
            optional: true,
            children: (
              <>
                Describes the picture. Required with <C>src</C>; use <C>&quot;&quot;</C> only for a decorative picture.
              </>
            ),
          },
          { name: "srcSet", type: "string", optional: true, children: "As on <img>." },
          { name: "sizes", type: "string", optional: true, children: "As on <img>." },
          {
            name: "width",
            type: "number",
            optional: true,
            children: "Intrinsic width in px, as on <img>. With height, reserves the space before it loads.",
          },
          { name: "height", type: "number", optional: true, children: "Intrinsic height in px, as on <img>." },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            optional: true,
            children: "As on <img>. Needed for a picture from another origin, which must also be served with CORS.",
          },
          { name: "loading", type: '"lazy" | "eager"', default: '"lazy"', children: "As on <img>." },
          {
            name: "focus",
            type: "[number, number]",
            default: "[0.5, 0.5]",
            children: "Which part of the picture stays in view when it is cropped to fit, x and y from 0 to 1.",
          },
          {
            name: "children",
            type: "ReactNode",
            optional: true,
            children: "Content under the water, instead of a picture. The water adds light and shading over it.",
          },
          {
            name: "ambient",
            type: "boolean",
            default: "true",
            children: "Whether small drops land on the water by themselves now and then.",
          },
          {
            name: "touch",
            type: '"scroll" | "ripple"',
            default: '"scroll"',
            children:
              "What a swipe does on a touch screen. scroll: up and down swipes scroll the page; sideways drags and taps make ripples. ripple: every drag makes ripples and the page doesn't scroll from it.",
          },
          {
            name: "strength",
            type: "number",
            default: "1",
            children: "How strongly the ripples bend the picture, 0 to 2. 1 bends up to 18 CSS px.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children:
              "Which palette the water's tint and light use. Auto follows your site's own switch, or else the visitor's system setting; pass your own toggle's value to override it.",
          },
          {
            name: "stoneLabel",
            type: "string",
            default: '"Drop a stone"',
            children: "Accessible name of the keyboard button that drops a stone.",
          },
        ]}
      />
      <p className={p}>
        Everything else (<C>className</C>, <C>style</C>, <C>ref</C>, event handlers) goes to the root <C>&lt;div&gt;</C>
        .
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-pond-tint",
            light: "rgb(52 84 78)",
            dark: "rgb(14 30 32)",
            children: "The colour the water tints the picture with.",
          },
          {
            name: "--anwyn-pond-tint-amount",
            light: "0.06",
            dark: "0.1",
            children: "How much of that tint is mixed in, 0 to 1.",
          },
          {
            name: "--anwyn-pond-glint",
            light: "#fffaf0",
            dark: "#dfeae6",
            children: "The colour of the light on the crests.",
          },
          {
            name: "--anwyn-pond-glint-amount",
            light: "0.5",
            dark: "0.35",
            children: "How bright the highlights get, 0 to 1.",
          },
          {
            name: "--anwyn-pond-shade",
            light: "#0d1a1a",
            dark: "#000a0c",
            children: "The colour of the shading on the far slopes.",
          },
          {
            name: "--anwyn-pond-shade-amount",
            light: "0.35",
            dark: "0.45",
            children: "How dark the shading gets, 0 to 1.",
          },
          { name: "--anwyn-pond-radius", light: "0px", children: "Corner radius of the box." },
          { name: "--anwyn-pond-ring", light: "currentColor", children: "Colour of the focus ring around the pond." },
        ]}
      />
      <p className={p}>
        Colours and amounts are read when the pond starts and when the colour scheme changes. Changing them any other
        way takes effect on the next theme change or remount. The pond has no size of its own beyond its picture: give
        it one with a class, and use <C>aspect-ratio</C> to keep the shape.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        In image mode a screen reader hears the picture&apos;s <C>alt</C>, then &quot;Drop a stone, button&quot;. In
        content mode it reads your content as written, then the button. The canvas is hidden, and nothing is announced
        when drops land.
      </p>
      <Table
        head={["Key", "What it does"]}
        rows={[
          [<C key="k">Tab</C>, "Moves focus to the Drop a stone button. A ring appears around the whole pond."],
          [<C key="k">Enter</C>, "Drops a stone at the centre."],
          [<C key="k">Space</C>, "Drops a stone at the centre."],
        ]}
      />
      <p className={p}>
        On touch screens vertical swipes scroll the page by default, so the pond never traps a scroll. Taps drop a
        stone, and sideways drags make ripples. Use <C>touch=&quot;ripple&quot;</C> when the pond is the whole point of
        the screen and you want every drag to count.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        With reduced motion on, the picture lies under one frozen ring: a stone&apos;s ripples caught a little over a
        second after it landed, slightly off centre. There are no ambient drops, the pond ignores the pointer, and the
        keyboard button is not rendered. Over content, the same ring of light lies over it.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        A picture from another origin needs CORS, because the pond reads its pixels: serve it with{" "}
        <C>Access-Control-Allow-Origin</C> and pass <C>crossOrigin=&quot;anonymous&quot;</C>. Without it, the plain
        picture is shown and a warning appears in development.
      </p>
      <p className={p}>
        If WebGL isn&apos;t available, or the shaders fail to compile, the plain picture (or plain content) is shown
        with no button. If the picture fails to load, the browser shows its alt text.
      </p>
      <p className={p}>
        Content mode can&apos;t bend live content, by design. Bending would mean drawing the content into a picture
        first, and it would stop being text you can select and click.
      </p>
      <p className={p}>
        The pond sleeps when its ripples have faded, when it is scrolled out of view and when the tab is hidden. With{" "}
        <C>ambient</C> off, a calm pond runs no frames and no timers.
      </p>

      <PhotoCredits files={["p15.jpg"]} />
    </DocPage>
  );
}
