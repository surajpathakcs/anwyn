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
import { SortableDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "sortable") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

const keys = [
  ["Space or Enter", "Picks the row up, and puts it down."],
  ["Up and Down", "Move it while it's picked up."],
  ["Escape", "Puts everything back as it was."],
] as const;

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Sortable">
        A list to put in order by hand. Carry a row by its handle, sort them all at once, or remove one and change your
        mind.
      </DocHeader>

      <SortableDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The row you carry stays exactly under your hand while the others step aside for it. Let go and it settles from
        where you left it. Near the edge of the window, the page scrolls along.
      </p>
      <p className={p}>
        Every change of order glides, not only the ones made by hand. Sort the array and each row finds its own way.
        Remove a row and there are six seconds to bring it back, to the same place. The time stands still while the
        message is pointed at.
      </p>

      <Blueprint slug="sortable">The third row, carried up past the middle of the second.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="sortable" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";

const [places, setPlaces] = useState(trip);

<Sortable
  label="Places to visit"
  items={places}
  onItemsChange={setPlaces}
  keyOf={(place) => place.id}
  nameOf={(place) => place.name}
  removable
>
  {(place) => <Place {...place} />}
</Sortable>`}</Code>

      <h3 className={h3}>Sorting</h3>
      <p className={p}>There&apos;s nothing to call. Change the order of your items and the rows glide there.</p>
      <Code>{`setPlaces([...places].sort((a, b) => a.name.localeCompare(b.name)));`}</Code>

      <h3 className={h3}>Another language</h3>
      <Code>{`<Sortable
  labels={{
    move: (name) => \`\${name} verschieben\`,
    remove: (name) => \`\${name} entfernen\`,
    removed: (name) => \`\${name} entfernt\`,
    undo: "Rückgängig",
  }}
  …
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "T[]", children: "The items, in order." },
          { name: "onItemsChange", type: "(items: T[]) => void", children: "Called with the new list." },
          { name: "keyOf", type: "(item: T) => string", children: "A stable, unique key for an item." },
          {
            name: "nameOf",
            type: "(item: T) => string",
            children: "Its name, for screen readers and the undo message.",
          },
          { name: "children", type: "(item: T) => ReactNode", children: "Draws an item." },
          { name: "label", type: "string", children: "The list's name for screen readers." },
          { name: "removable", type: "boolean", default: "false", children: "Let items be removed, and brought back." },
          { name: "empty", type: "ReactNode", optional: true, children: "Shown when nothing is left." },
          { name: "labels", type: "SortableLabels", optional: true, children: "What it says, for translating." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-sortable-gap", light: "0.5rem", dark: "0.5rem", children: "The space between rows." },
          { name: "--anwyn-sortable-radius", light: "1.1rem", dark: "1.1rem", children: "Their corners." },
          { name: "--anwyn-sortable-card", light: "#ffffff", dark: "#1e1e1e", children: "A row." },
          {
            name: "--anwyn-sortable-ink",
            light: "#1e1e1e",
            dark: "#ededed",
            children: "Its words, and the undo message.",
          },
          { name: "--anwyn-sortable-quiet", light: "#737373", dark: "#949494", children: "The handle and the cross." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Everything can be done by key, from the row&apos;s handle. Screen readers hear where the row is as it moves.
      </p>
      <dl className="mt-5 grid gap-x-8 gap-y-3 leading-7 sm:grid-cols-[10rem_1fr]">
        {keys.map(([key, what]) => (
          <div key={key} className="contents">
            <dt>
              <C>{key}</C>
            </dt>
            <dd className="text-foreground/85">{what}</dd>
          </div>
        ))}
      </dl>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>A carried row still follows your hand. Everything else changes at once.</p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p29.jpg", "p1043.jpg", "p1050.jpg"]} />
    </DocPage>
  );
}
