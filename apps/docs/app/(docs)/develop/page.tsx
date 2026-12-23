import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Develop, type DevelopPhoto } from "anwyn/develop";
import "anwyn/develop.css";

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
import { DevelopPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "develop") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

const photos: DevelopPhoto[] = [
  { src: "/samples/p1015.jpg", alt: "People on a flat cliff top above a long blue fjord", caption: "the fjord, early" },
  {
    src: "/samples/p1018.jpg",
    alt: "A wet single-track road winding under green cliffs in mist",
    caption: "road to the pass",
  },
  { src: "/samples/p1039.jpg", alt: "A tall waterfall falling into a mossy green gorge", caption: "falls, after rain" },
  { src: "/samples/p10.jpg", alt: "Treetops in front of a calm blue sea and far hills", caption: "above the trees" },
  { src: "/samples/p29.jpg", alt: "Snow on steep mountains under a clear blue sky", caption: "last light, snow" },
];

// The captions in a handwriting face from the visitor's system, as a person would write on the strip.
const hand = { "--anwyn-develop-caption-font": '"Segoe Script", "Bradley Hand", cursive' } as CSSProperties;

export default function DevelopPage() {
  return (
    <DocPage>
      <DocHeader name={piece.name}>
        Instant photos on a table. They develop one by one as you reach them. Pick one up and toss it; it slides and
        settles.
      </DocHeader>

      <DevelopPlayground />

      <Blueprint slug="develop">
        Real instant-film proportions. Each photo develops through an SVG filter per channel: blue first, red last,
        mid-tones lifting as the gamma falls from 2.2 to 1.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The photos lie on a table: an ordinary row that wraps, with each print nudged and tilted a little by a seeded
        random number so the table looks strewn, not gridded. The same seed gives the same table on the server and in
        the browser, so nothing jumps when the page wakes up.
      </p>
      <p className={p}>
        When you reach a photo it is a flat, murky teal, like film just out of the camera. Then it develops. The shadows
        come up first in cool blue-green, then the mid-tones, and the warm colours arrive last, over about eight
        seconds. Photos start one after another, 0.7 seconds apart, and only once they are in view. Development pauses
        while you scroll away and carries on when you come back.
      </p>
      <p className={p}>
        Each photo is an object. Pick it up and it lifts a little and its shadow grows. Drag it by a corner and it
        swings so that corner leads, as paper does. Let go while moving and it slides across the table, turning
        slightly, and comes to rest. The edge of the table simply stops it.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="develop" />
      <Code>{`import "anwyn/develop.css";`}</Code>
      <p className={p}>Anwyn needs React 19 or later.</p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Develop } from "anwyn/develop";
import "anwyn/develop.css";

export default function Table() {
  return (
    <Develop
      photos={[
        { src: "/fjord.jpg", alt: "A long blue fjord", caption: "the fjord, early" },
        { src: "/road.jpg", alt: "A wet road under green cliffs", caption: "road to the pass" },
      ]}
    />
  );
}
`}</Code>
      <p className={p}>
        The table fills the width it is given and grows in height as the photos wrap. Photos are always yours; the
        component bakes none in.
      </p>

      <h3 className={h3}>A handwriting font</h3>
      <p className={p}>
        Captions use the font of the page. A handwriting face suits them. Load any handwriting font yourself and point
        the variable at it.
      </p>
      <Code>{`
<Develop
  photos={photos}
  style={{ "--anwyn-develop-caption-font": "var(--font-hand)" } as CSSProperties}
/>
`}</Code>

      <h3 className={h3}>Already developed</h3>
      <p className={p}>
        <C>duration=&#123;0&#125;</C> shows every photo developed from the start, with no development at all.
      </p>
      <Code>{`<Develop photos={photos} duration={0} />`}</Code>

      <h3 className={h3}>A different strew</h3>
      <p className={p}>
        <C>seed</C> changes the small offsets and tilts. Same seed, same table.
      </p>
      <Code>{`<Develop photos={photos} seed={7} />`}</Code>

      <h3 className={h3}>On a narrow table</h3>
      <p className={p}>The photos keep a minimum size and wrap, one or two to a row.</p>
      <Develop className="mt-6 max-w-sm rounded-2xl bg-code" photos={photos} seed={3} style={hand} />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "photos",
            type: "DevelopPhoto[]",
            children: "The photos, in reading order. Each develops when it comes into view, one after another.",
          },
          {
            name: "duration",
            type: "number",
            default: "8000",
            children: "How long one photo takes to develop, in milliseconds, 0 to 60000. 0 shows them developed.",
          },
          {
            name: "seed",
            type: "number",
            default: "1",
            children: "Changes how the photos are strewn (their small offsets and tilts). Same seed, same table.",
          },
          {
            name: "touch",
            type: '"scroll" | "drag"',
            default: '"scroll"',
            children: (
              <>
                What a drag on a photo does on touch screens. <C>&quot;scroll&quot;</C>: vertical swipes scroll the
                page; a sideways drag or a long press picks the photo up. <C>&quot;drag&quot;</C>: any drag on a photo
                picks it up, and the page doesn&apos;t scroll from swipes that start on a photo.
              </>
            ),
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children:
              "Which palette the photo paper and shadows use. Auto follows your site's own switch, or else the visitor's system setting. If your site has its own toggle, pass its value.",
          },
          {
            name: "labels",
            type: "DevelopLabels",
            default: "English",
            children: "Screen-reader words. Each one you leave out keeps its default. Override them to translate.",
          },
          {
            name: "className, style, ref",
            type: "div props",
            default: "none",
            children: "Reach the table's root element. Any other div prop is passed on too.",
          },
        ]}
      />

      <h3 className={h3}>DevelopPhoto</h3>
      <PropsTable
        rows={[
          { name: "src", type: "string", children: "The picture. Any URL an <img> can load." },
          {
            name: "alt",
            type: "string",
            children: 'Describes the picture for screen readers. Use "" only if the caption says it all.',
          },
          {
            name: "caption",
            type: "string",
            default: "none",
            children: "Written on the white strip under the picture. Keep it short: one or two lines.",
          },
          {
            name: "id",
            type: "string",
            default: "src",
            children:
              "A stable identity, so adding or reordering photos keeps each one's place and development. Give each photo a unique id.",
          },
          { name: "srcSet", type: "string", default: "none", children: "Passed to the <img>." },
          {
            name: "sizes",
            type: "string",
            default: '"(max-width: 640px) 45vw, 14rem"',
            children: "Passed to the <img>.",
          },
          {
            name: "focus",
            type: "[number, number]",
            default: "[0.5, 0.5]",
            children:
              "Which part of the picture stays in the square window, as [x, y] from 0 to 1, like object-position.",
          },
        ]}
      />

      <h3 className={h3}>DevelopLabels</h3>
      <PropsTable
        rows={[
          {
            name: "hint",
            type: "string",
            default: "Press Enter to pick it up. ...",
            children: "Read after each photo's name.",
          },
          {
            name: "pickedUp",
            type: "(name) => string",
            default: "Picked up {name}.",
            children: "Announced when a photo is picked up with the keyboard.",
          },
          {
            name: "putDown",
            type: "(name) => string",
            default: "Put down {name}.",
            children: "Announced when it is put down.",
          },
          {
            name: "putBack",
            type: "(name) => string",
            default: "Put {name} back.",
            children: "Announced when Escape puts it back.",
          },
          {
            name: "untitled",
            type: "(index, count) => string",
            default: "Photo {n} of {count}",
            children: "Name for a photo with no alt and no caption.",
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-develop-size",
            light: "clamp(8.5rem, 30%, 13.5rem)",
            children: "Photo width, as a share of the table.",
          },
          { name: "--anwyn-develop-gap", light: "1rem", children: "Space between photos at rest." },
          {
            name: "--anwyn-develop-pad",
            light: "1.5rem",
            children:
              "Table padding: the room around the photos at rest. Tossed photos may slide into it but never off the table.",
          },
          { name: "--anwyn-develop-table", light: "transparent", children: "The table surface." },
          { name: "--anwyn-develop-paper", light: "#fbfaf6", dark: "#e9e6de", children: "The photo's white frame." },
          {
            name: "--anwyn-develop-latent",
            light: "rgb(48 64 66)",
            children:
              "Undeveloped film colour (the chemistry; read from script, so it takes effect on the next theme change or remount).",
          },
          { name: "--anwyn-develop-ink", light: "#3b3a36", children: "Caption ink." },
          {
            name: "--anwyn-develop-caption-font",
            light: "inherit",
            children: "Caption font. A handwriting face suits it.",
          },
          {
            name: "--anwyn-develop-shadow",
            light: "see the stylesheet",
            dark: "see the stylesheet",
            children: "Shadow at rest.",
          },
          {
            name: "--anwyn-develop-shadow-held",
            light: "see the stylesheet",
            dark: "see the stylesheet",
            children: "Shadow when lifted.",
          },
          { name: "--anwyn-develop-ring", light: "currentColor", children: "Focus ring." },
        ]}
      />
      <p className={p}>
        Size the table with <C>className</C> or <C>style</C>. Photos wrap to the width they are given, and the table
        grows in height to fit them. The root state is on <C>data-anwyn-state</C>: <C>latent</C>, <C>developing</C>,{" "}
        <C>developed</C> or <C>still</C>. Each photo has <C>data-anwyn-film</C>: <C>latent</C>, <C>developing</C>,{" "}
        <C>developed</C> or <C>error</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The photos are a list of buttons. A screen reader reads each one as its alt text and caption, then &quot;toggle
        button, not pressed&quot;, then the hint: &quot;Press Enter to pick it up. Then arrow keys move it, R turns it,
        Enter puts it down, Escape puts it back.&quot; Development is not announced; the alt text is the content from
        the start. When you pick a photo up with the keyboard, a polite live region says &quot;Picked up {"{name}"}
        .&quot;, then &quot;Put down {"{name}"}.&quot; or &quot;Put {"{name}"} back.&quot;
      </p>
      <Table
        head={["Key (photo focused)", "Not picked up", "Picked up"]}
        rows={[
          [<C key="k">Enter / Space</C>, "Pick it up", "Put it down where it is"],
          [<C key="k">Arrow keys</C>, "Nothing; the page scrolls as usual", "Move 16px (Shift: 64px)"],
          [<C key="k">R / Shift+R</C>, "Nothing", "Turn 5 degrees clockwise / anticlockwise"],
          [<C key="k">Escape</C>, "Nothing", "Put it back where it was when picked up"],
          [<C key="k">Tab</C>, "Move on", "Put it down where it is, then move on"],
        ]}
      />
      <h3 className={h3}>Touch screens</h3>
      <p className={p}>
        By default a visitor can always scroll past the table. Vertical swipes scroll the page; a sideways drag or a
        long press (a third of a second without moving) picks a photo up. Use <C>touch=&quot;drag&quot;</C> when the
        table is the point of the page: any drag then picks a photo up, and the page won&apos;t scroll from swipes that
        start on a photo.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The photos lie on the table already developed, strewn at their seeded offsets and tilts, each with its resting
        shadow: a still life of prints. Nothing develops and nothing slides. You can still pick a photo up and drag it,
        and it follows the pointer exactly, with no swing, no easing and no slide on release. Keyboard moves jump.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>No CORS needed: development is an SVG filter on an ordinary image.</p>
      <p className={p}>
        Captions are text: they&apos;re selectable by screen readers but not by mouse, since the photo is a drag
        surface.
      </p>

      <PhotoCredits files={["p1015.jpg", "p1018.jpg", "p1039.jpg", "p10.jpg", "p29.jpg"]} />
    </DocPage>
  );
}
