import type { Metadata } from "next";
import { Sundial } from "anwyn/sundial";
import "anwyn/sundial.css";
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
import { SundialPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "sundial") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Sundial">
        The real sun&apos;s shadow for a place on Earth, right now. The hour marks are where today&apos;s shadow falls
        each hour. Move across the dial to run through the day.
      </DocHeader>

      <SundialPlayground />

      <Blueprint slug="sundial">
        A vertical pin of height h casts a shadow h / tan(altitude) long, pointing away from the sun&apos;s azimuth.
        Today&apos;s hours are marked where that shadow falls.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        From the date and the place, it works out where the sun is: how high above the horizon, and in which compass
        direction. A short brass pin in the middle casts a shadow the way the real sun would, so the shadow swings and
        lengthens through the day. Sunrise and sunset are the moments the sun&apos;s centre is 0.833 degrees below the
        horizon, which allows for the bending of light in the air and the size of the sun.
      </p>
      <p className={p}>
        The hour numbers around the rim are not fixed. Each one sits where the shadow falls at that hour on today&apos;s
        date, in the place&apos;s own time zone. In winter the marks bunch toward the north side; in summer they spread
        wider. A faint curve shows the path of the shadow&apos;s tip across the day.
      </p>
      <p className={p}>
        At night the dial lies in a cool dusk with no shadow, and the caption says when the sun comes back. In the polar
        summer the sun never sets and the shadow circles all day; in the polar winter it never rises and the dial stays
        dim.
      </p>

      <h3 className={h3}>Three places</h3>
      <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-3">
        <Sundial
          latitude={51.5074}
          longitude={-0.1278}
          timeZone="Europe/London"
          place="London"
          className="max-w-[14rem]"
        />
        <Sundial
          latitude={78.2232}
          longitude={15.6267}
          timeZone="Arctic/Longyearbyen"
          place="Longyearbyen"
          className="max-w-[14rem]"
        />
        <Sundial
          latitude={-33.8688}
          longitude={151.2093}
          timeZone="Australia/Sydney"
          place="Sydney"
          className="max-w-[14rem]"
        />
      </div>

      <h2 className={h2}>Install</h2>
      <Install slug="sundial" />
      <Code>{`import "anwyn/sundial.css";`}</Code>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Sundial } from "anwyn/sundial";
import "anwyn/sundial.css";

<Sundial latitude={27.7172} longitude={85.324} timeZone="Asia/Kathmandu" place="Kathmandu" />
`}</Code>
      <p className={p}>Show a fixed moment instead of the live time.</p>
      <Code>{`<Sundial ... time={Date.UTC(2026, 5, 21, 6, 0)} />`}</Code>
      <p className={p}>Use 24 hour times.</p>
      <Code>{`<Sundial ... hourCycle="h23" />`}</Code>
      <p className={p}>Write your own caption, or leave it out.</p>
      <Code>{`
<Sundial ... caption={(m) => (m.live ? \`\${m.formatted} now\` : m.formatted)} />
<Sundial ... caption={false} />
`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "latitude", type: "number", children: "Degrees, -90 (south) to 90 (north). Clamped to that range." },
          {
            name: "longitude",
            type: "number",
            children: "Degrees, -180 (west) to 180 (east). Wrapped into that range.",
          },
          {
            name: "timeZone",
            type: "string",
            children:
              "The place's IANA time zone, such as Asia/Kathmandu. An unknown one falls back to mean solar time for the longitude, with a warning in development.",
          },
          { name: "place", type: "string", children: "The place's name, used in the caption and the accessible name." },
          {
            name: "time",
            type: "number | Date",
            default: "live",
            children:
              "Show this moment (ms since 1970, or a Date). With it there is no clock; scrubbing returns to it.",
          },
          {
            name: "locale",
            type: "string",
            default: "visitor's",
            children: "Language and region for times, such as en-GB.",
          },
          { name: "hourCycle", type: '"h12" | "h23"', default: "locale's", children: "12 or 24 hour times." },
          {
            name: "caption",
            type: "boolean | (moment) => ReactNode",
            default: "true",
            children: "The line under the dial. false removes it; a function gets the moment.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette the stone uses. auto follows the system setting.",
          },
          {
            name: "label",
            type: "string",
            default: "Sundial for {place}",
            children: "The accessible name of the dial.",
          },
        ]}
      />
      <p className={p}>
        Every other prop goes to the root <C>figure</C>, including <C>className</C>, <C>style</C> and <C>ref</C>.
      </p>
      <h3 className={h3}>The moment</h3>
      <p className={p}>
        A caption function receives a <C>SundialMoment</C>.
      </p>
      <Table
        head={["Field", "Type", "What it is"]}
        rows={[
          [<C key="a">time</C>, <C key="b">number</C>, "The moment shown, ms since 1970 (UTC)."],
          [
            <C key="a">live</C>,
            <C key="b">boolean</C>,
            "True for the live time (or the time prop), false while scrubbing.",
          ],
          [
            <C key="a">altitude</C>,
            <C key="b">number</C>,
            "The sun's height above the horizon in degrees, negative below.",
          ],
          [<C key="a">azimuth</C>, <C key="b">number</C>, "The sun's direction in degrees clockwise from north."],
          [
            <C key="a">sunrise, sunset</C>,
            <C key="b">number | null</C>,
            "Today's sunrise and sunset in ms, or null when they don't happen.",
          ],
          [
            <C key="a">polar</C>,
            <C key="b">&quot;day&quot; | &quot;night&quot; | null</C>,
            "day or night when the sun stays up or down all day.",
          ],
          [
            <C key="a">formatted</C>,
            <C key="b">string</C>,
            "The time for the locale in the place's zone, such as 3:42 PM.",
          ],
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-sundial-size", light: "22rem", children: "The largest width of the dial." },
          { name: "--anwyn-sundial-rim", light: "#d9d3c6", dark: "#2a2925", children: "The outer ring of stone." },
          { name: "--anwyn-sundial-face-hi", light: "#f3efe7", dark: "#45423b", children: "The lit side of the face." },
          {
            name: "--anwyn-sundial-face-lo",
            light: "#ddd6c8",
            dark: "#312f2a",
            children: "The shaded side of the face.",
          },
          {
            name: "--anwyn-sundial-line",
            light: "#b9b09f",
            dark: "#5a554b",
            children: "The inner rings and the day curve.",
          },
          { name: "--anwyn-sundial-ink", light: "#5f5748", dark: "#b8af9d", children: "Hour numbers, ticks and dots." },
          {
            name: "--anwyn-sundial-shadow",
            light: "rgb(40 34 26 / 0.42)",
            dark: "rgb(0 0 0 / 0.55)",
            children: "The shadow.",
          },
          { name: "--anwyn-sundial-pin", light: "#8a6a3c", dark: "#9a7a48", children: "The brass pin." },
          { name: "--anwyn-sundial-pin-hi", light: "#e0c38f", dark: "#d8bd8c", children: "The glint on the pin." },
          {
            name: "--anwyn-sundial-night",
            light: "rgb(20 24 40 / 0.35)",
            dark: "rgb(5 8 20 / 0.45)",
            children: "The dusk laid over the dial at night.",
          },
          { name: "--anwyn-sundial-caption", light: "currentColor", children: "The caption's colour." },
          { name: "--anwyn-sundial-ring-focus", light: "currentColor", children: "The keyboard focus ring." },
        ]}
      />
      <p className={p}>
        The dial fills its parent up to <C>--anwyn-sundial-size</C>; set a width or a max width on it to make it
        smaller. On dials narrower than 280px only every third hour keeps its number.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        After the page loads, the dial is a slider named &ldquo;Sundial for Kathmandu&rdquo; (or your label). Its value
        is the minutes after local midnight, and its value text says what the sun is doing, for example:
      </p>
      <Code>{`
3:42 PM. The sun is 23° up, in the south-west.
5:10 AM. The sun is down; it rises at 6:49 AM.
9:10 PM. The sun is down; it set at 5:13 PM.
12:00 PM. The sun stays down all day today.
12:00 AM. The sun stays up all day today; it's 12° up, in the north.
`}</Code>
      <p className={p}>
        The value text changes at most once per minute shown. The caption is plain text, read in order.
      </p>
      <Table
        head={["Key", "What it does"]}
        rows={[
          ["Right, Up", "15 minutes later (Shift: an hour)."],
          ["Left, Down", "15 minutes earlier (Shift: an hour)."],
          ["Page Up, Page Down", "3 hours later or earlier."],
          ["Home, End", "Sunrise, sunset (00:00 and 23:59 when there are none)."],
          ["Escape", "Back to the live time. Leaving the dial does the same."],
        ]}
      />
      <p className={p}>
        With a mouse, move across the dial: the left edge is 45 minutes before sunrise and the right edge 45 minutes
        after sunset. On touch, drag sideways; vertical swipes still scroll the page. Lifting your finger returns to
        now.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The dial shows the honest present: the real shadow for now, today&apos;s hour marks and curve, and the dusk if
        it is dark. It still keeps time, stepping every 30 seconds, because that is information. Scrubbing and keys jump
        straight to the chosen time without a sweep.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>The time is read only after the page loads, so server HTML has the dial without its shadow.</p>
      <p className={p}>
        Accurate to about a minute for sunrise and sunset; it doesn&apos;t account for hills or buildings.
      </p>
    </DocPage>
  );
}
