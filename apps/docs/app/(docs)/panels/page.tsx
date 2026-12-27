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
import { PanelsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "panels") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Panels">
        A row of tall photos with one open. Point at another and it opens like a window. On a phone, tap one.
      </DocHeader>

      <PanelsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The photo behind a panel stays still and keeps its own size. Only the opening widens, so nothing stretches or
        zooms on the way.
      </p>
      <p className={p}>
        One panel is always open. A mouse has to rest on another for a moment before it opens, so crossing the row
        doesn&apos;t set everything moving. Where there is little width, the panels lie one above the other and open
        downwards.
      </p>

      <Blueprint slug="panels">One panel open, and another halfway there.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="panels" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Panels } from "anwyn/panels";
import "anwyn/panels.css";

<Panels
  label="Rooms"
  items={[
    {
      id: "ridge",
      title: "The Ridge",
      detail: "The top room, with a window over the road.",
      src: "/ridge.jpg",
      alt: "A narrow road below green cliffs.",
    },
    {
      id: "sound",
      title: "The Sound",
      detail: <>It faces the water. <a href="/rooms/sound">See the room</a></>,
      src: "/sound.jpg",
      alt: "Dark treetops in front of blue water.",
      position: "55% 38%",
    },
  ]}
/>`}</Code>
      <p className={p}>
        <C>position</C> says which part of the photo to keep in view. It takes what CSS <C>object-position</C> takes.
        Choose photos that still make sense as a narrow slice.
      </p>

      <h3 className={h3}>Only when pressed</h3>
      <p className={p}>A resting mouse then does nothing. A click, a tap or a key opens a panel.</p>
      <Code>{`<Panels openOn="press" label="Rooms" items={rooms} />`}</Code>

      <h3 className={h3}>Keeping track of it yourself</h3>
      <p className={p}>
        Pass <C>value</C> and <C>onValueChange</C> to open a panel from elsewhere, or to show something beside it. An id
        that isn&apos;t in the list opens the first panel.
      </p>
      <Code>{`const [room, setRoom] = useState("ridge");

<Panels label="Rooms" items={rooms} value={room} onValueChange={setRoom} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, title, detail?, src, alt, position? }[]",
            children: "The panels, in order. The detail shows when its panel is open, and may hold links.",
          },
          { name: "label", type: "string", children: "The list's name for screen readers." },
          {
            name: "defaultValue",
            type: "string",
            default: "the first",
            children: "The id of the panel to start with.",
          },
          {
            name: "value",
            type: "string",
            optional: true,
            children: "The open panel's id, if you keep track of it yourself.",
          },
          {
            name: "onValueChange",
            type: "(id: string) => void",
            optional: true,
            children: "Called when another panel opens.",
          },
          {
            name: "openOn",
            type: '"hover" | "press"',
            default: '"hover"',
            children: "Whether a resting mouse opens a panel. A press always does.",
          },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>The words lie on photographs, so the colours are the same in light and dark.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-panels-height", light: "30rem", dark: "30rem", children: "The row's height." },
          {
            name: "--anwyn-panels-open",
            light: "20rem",
            dark: "20rem",
            children: "The open panel's height when they lie one above the other.",
          },
          {
            name: "--anwyn-panels-closed",
            light: "5rem",
            dark: "5rem",
            children: "A closed panel's width when they stand in a row.",
          },
          {
            name: "--anwyn-panels-row",
            light: "3.75rem",
            dark: "3.75rem",
            children: "A closed panel's height when they lie one above the other.",
          },
          { name: "--anwyn-panels-gap", light: "0.5rem", dark: "0.5rem", children: "Between the panels." },
          { name: "--anwyn-panels-radius", light: "1.25rem", dark: "1.25rem", children: "The corners." },
          { name: "--anwyn-panels-ink", light: "#fbfaf6", dark: "#fbfaf6", children: "The words." },
          { name: "--anwyn-panels-shade", light: "#14130f", dark: "#14130f", children: "The shade behind the words." },
          { name: "--anwyn-panels-ring", light: "currentColor", dark: "currentColor", children: "The focus ring." },
          { name: "--anwyn-panels-time", light: "700ms", dark: "700ms", children: "How long opening takes." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a list, and each panel has a button that says whether it is open. Tab goes from button to button and into
        the open panel&apos;s links. Enter or Space opens a panel. The arrows, Home and End move between the buttons
        without opening anything. The words of closed panels can&apos;t be reached.
      </p>
      <p className={p}>
        Every photo needs its <C>alt</C> text. If a photo adds nothing to the title, leave it empty.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>A panel opens at once.</p>
      <PhotoCredits files={["p1018.jpg", "p10.jpg", "p15.jpg", "p1050.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
