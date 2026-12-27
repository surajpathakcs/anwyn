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
import { GlobeDemo, PlainDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "globe") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Globe">
        The world as it looks from space, in the light it has right now. Where it&apos;s night on the globe, it&apos;s
        night there. Turn it with a finger, and press a place to bring it round.
      </DocHeader>

      <GlobeDemo />

      <Blueprint slug="globe">
        The sun stands straight above one place at any moment. Everything within a quarter turn of it has day; the edge
        is dusk.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Use it to show where something is or comes from: guests, offices, parcels, readers. Each place has a name on the
        world and in a list under it. Press either and the world turns there, the short way round, from however
        it&apos;s moving at the time.
      </p>
      <p className={p}>
        The light is worked out from the clock, and moves on every minute. The world is made of satellite photographs:
        land, sea and ice by day, and the lights of its cities by night. Clouds lie over it and cast faint shadows, low
        sun brings the mountains out, and the sea shines where the sun stands over it. They&apos;re the clouds of one
        day, not today&apos;s weather.
      </p>
      <p className={p}>
        Names never lie on each other. When there isn&apos;t room for all, the ones nearest to you stay, and the others
        are still dots you can press. The chosen one always shows while it&apos;s on this side.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="globe" />
      <Code>{`import "anwyn/globe.css";`}</Code>
      <p className={p}>Anwyn needs React 19 or later.</p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Globe } from "anwyn/globe";
import "anwyn/globe.css";

const places = [
  { id: "house", at: [57.28, -6.18], label: "The guest house", content: "Four rooms on Skye" },
  { id: "oslo", at: [59.91, 10.75], label: "Oslo", content: "44 guests this year" },
];

<Globe
  label="Where our guests come from"
  places={places}
  routes={[{ from: "oslo", to: "house" }]}
  turn
/>
`}</Code>
      <p className={p}>
        <C>at</C> is latitude first, then longitude, as maps show them. Keep <C>places</C> and <C>routes</C> outside
        your component or in a <C>useMemo</C>, so that they&apos;re only worked out again when they change.
      </p>

      <h3 className={h3}>At another moment</h3>
      <Code>{`<Globe label="..." sun={new Date("2026-06-21T12:00:00Z")} />`}</Code>
      <PlainDemo />
      <p className={p}>
        Pass <C>sun={"{false}"}</C> for even light all round, when the time of day has nothing to say.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the world shows, in words, for screen readers." },
          {
            name: "places",
            type: "GlobePlace[]",
            optional: true,
            children: (
              <>
                <C>id</C>, <C>at</C> (latitude, longitude), <C>label</C>, and <C>content</C> to show under the name once
                it&apos;s chosen.
              </>
            ),
          },
          {
            name: "routes",
            type: "{ from, to }[]",
            optional: true,
            children: "Arcs between places, by id. They draw themselves once, when first seen.",
          },
          { name: "selected", type: "string | null", optional: true, children: "The chosen place, if you keep it." },
          { name: "defaultSelected", type: "string | null", default: "null", children: "The one it starts with." },
          {
            name: "onSelectedChange",
            type: "(id: string | null) => void",
            optional: true,
            children: "Someone chose a place, or let go of it.",
          },
          {
            name: "sun",
            type: '"now" | Date | false',
            default: '"now"',
            children: "Which moment's light it has, or false for even light. An invalid date counts as now.",
          },
          {
            name: "turn",
            type: "boolean",
            default: "false",
            children: "Turns slowly by itself, until someone touches it or reaches it by key.",
          },
          {
            name: "labels",
            type: "Partial<GlobeLabels>",
            optional: true,
            children: (
              <>
                The words for screen readers: <C>turn</C>, <C>facing</C>, <C>light</C> and <C>route</C>.
              </>
            ),
          },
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
        .
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-globe-size",
            light: "34rem",
            children: "The widest it gets. It fills less if there's less.",
          },
          { name: "--anwyn-globe-pin", light: "#fffdf8", children: "A place by day." },
          { name: "--anwyn-globe-lamp", light: "#ffdfae", children: "A place by night." },
          { name: "--anwyn-globe-route", light: "#fffaf0", children: "Routes, and the ring round the chosen place." },
          { name: "--anwyn-globe-surface", light: "#ffffff", dark: "#23221f", children: "Behind the names." },
          { name: "--anwyn-globe-ink", light: "#2b2a27", dark: "#f0eee8", children: "The names." },
          { name: "--anwyn-globe-muted", light: "#66635c", dark: "#aaa69c", children: "The list, and content." },
          {
            name: "--anwyn-globe-line",
            light: "rgb(43 42 39 / 0.12)",
            dark: "rgb(240 238 232 / 0.14)",
            children: "Hairlines, and behind the chosen name in the list.",
          },
          { name: "--anwyn-globe-accent", light: "#a3602a", dark: "#e8a264", children: "The lamps in the list." },
          { name: "--anwyn-globe-ring", light: "currentColor", children: "The focus ring." },
        ]}
      />
      <p className={p}>
        The world itself has the colours of its photographs, the same on a light page and a dark one. Names have a solid
        ground of their own, so they read the same over ice and over night.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The places are a list of real buttons, each with the light there now: &quot;Kathmandu, by night&quot;. Routes
        are read as a list. What you put in <C>content</C> comes after the list, and the world turns to show it when
        something in it takes the focus.
      </p>
      <Table
        head={["Key", "What it does"]}
        rows={[
          [
            <C key="k">Tab</C>,
            "Moves to the world, then to each place in the list, then into the chosen one's content.",
          ],
          [<C key="k">Arrow keys</C>, "On the world: turn it by 15 degrees, or tip it."],
          [<C key="k">Enter, Space</C>, "On a name: choose the place, or let go of it."],
          [<C key="k">Escape</C>, "Lets go of the chosen place."],
        ]}
      />
      <p className={p}>
        A finger that moves up or down scrolls the page as ever. One that starts sideways turns the world, and can then
        go any way it likes.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The world goes straight to a place, doesn&apos;t glide on or turn by itself, and the routes are there from the
        start. It still follows a finger.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The server sends a small soft picture of the same view, in even light if the time is <C>&quot;now&quot;</C>: it
        can&apos;t know when the page will be read. The world comes up over it, and sharpens once its photographs are
        there. Without WebGL it&apos;s painted from the same photographs, less finely, and turns too: softer while it
        moves, so that the page stays quick.
      </p>
      <p className={p}>
        The photographs are part of the package, so there&apos;s nothing to host or set up. They&apos;re about 360 kB,
        in files of their own that are only fetched when a globe comes near the view. If they can&apos;t be fetched, the
        soft one stays. They&apos;re AVIF, which browsers have read since early 2023.
      </p>
      <p className={p}>
        However many globes a page has, they share one WebGL context and one set of photographs, given back when the
        last one goes. A globe rests when nothing moves, out of view and in a hidden tab. The clouds drift only while
        it&apos;s moving. The photographs are for a whole world seen at once: it doesn&apos;t zoom.
      </p>
      <p className={p}>
        Imagery: NASA Earth Observatory,{" "}
        <a
          className="underline underline-offset-2"
          href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/"
        >
          Blue Marble
        </a>{" "}
        and{" "}
        <a
          className="underline underline-offset-2"
          href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/"
        >
          Black Marble
        </a>
        , changed for this use. NASA doesn&apos;t endorse Anwyn. If you publish the globe, credit NASA as the source.
      </p>
    </DocPage>
  );
}
