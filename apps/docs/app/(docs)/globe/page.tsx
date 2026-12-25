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
        A small world in the light it has right now. Where it&apos;s night on the globe, it&apos;s night there. Turn it
        with a finger, and press a place to bring it round.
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
        The light is worked out from the clock, and moves on every minute. A place where the sun has set lights a lamp,
        on the world and in the list. The mountains, deserts, forests and ice are where they are on Earth.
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
            children: "Which moment's light it has, or false for even light.",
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
          { name: "--anwyn-globe-sea", light: "#5f858d", dark: "#2f525d", children: "Deep water." },
          { name: "--anwyn-globe-shelf", light: "#9dbab6", dark: "#5d8583", children: "Water near the coasts." },
          { name: "--anwyn-globe-land", light: "#c3c19f", dark: "#a9a986", children: "Land." },
          { name: "--anwyn-globe-forest", light: "#82966d", dark: "#6c8260", children: "The great rainforests." },
          { name: "--anwyn-globe-sand", light: "#dcc8a0", dark: "#c6b088", children: "Deserts." },
          { name: "--anwyn-globe-stone", light: "#a69a89", dark: "#8f867a", children: "Mountains and the far north." },
          { name: "--anwyn-globe-ice", light: "#f3f3ef", dark: "#e4e7e6", children: "Ice, and the highest peaks." },
          { name: "--anwyn-globe-night", light: "#26343f", dark: "#1a252d", children: "The dark side." },
          { name: "--anwyn-globe-dusk", light: "#e8a264", children: "Low light, where the sun rises and sets." },
          { name: "--anwyn-globe-air", light: "#cfe3ea", dark: "#8fb4c6", children: "The air at its edge." },
          { name: "--anwyn-globe-pin", light: "#fffdf8", children: "A place by day." },
          { name: "--anwyn-globe-lamp", light: "#ffd08a", children: "A place by night." },
          { name: "--anwyn-globe-route", light: "#fff4e0", children: "Routes, and the ring round the chosen place." },
          { name: "--anwyn-globe-surface", light: "#fbfaf7", dark: "#23221f", children: "Behind the names." },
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
        The world&apos;s own colours are read when it starts and when the colour scheme changes. Names have a solid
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
        The server sends a still picture of the same view, in even light if the time is <C>&quot;now&quot;</C>: it
        can&apos;t know when the page will be read. The light comes up over it. Without WebGL the still picture stays,
        with the night on it, and turns too.
      </p>
      <p className={p}>
        It rests when nothing moves, out of view and in a hidden tab. The shape of the world is part of the code, about
        9 kB compressed, so there&apos;s nothing to fetch. Coasts are drawn for a whole world seen at once: small
        islands aren&apos;t there, and it doesn&apos;t zoom.
      </p>
      <p className={p}>
        The outlines come from{" "}
        <a className="underline underline-offset-2" href="https://www.naturalearthdata.com">
          Natural Earth
        </a>
        , which is in the public domain. The shapes of single peaks are made up; where the ranges run is not.
      </p>
    </DocPage>
  );
}
