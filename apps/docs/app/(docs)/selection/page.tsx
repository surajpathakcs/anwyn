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
import { SelectionDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "selection") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Selection">
        Each photo you pick leaves a small copy that flies to a pile on the toolbar. Pick a few, then hold Shift and
        click another to take everything between.
      </DocHeader>

      <SelectionDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A picked tile draws back inside a ring. Its copy crosses early and drops late, so it travels in an arc and lands
        as the toolbar comes up under it. You can pick the next one, or press a button, while it is still in the air.
      </p>
      <p className={p}>
        The pile shows the last three. When items are removed, the rest glide together to close the gap.
      </p>

      <Blueprint slug="selection">A copy on its way from the third tile to the pile.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="selection" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Selection } from "anwyn/selection";
import "anwyn/selection.css";

<Selection
  label="Photos of Skye"
  items={photos}
  keyOf={(photo) => photo.id}
  nameOf={(photo) => photo.name}
  thumb={(photo) => <img src={photo.small} alt="" />}
  actions={[
    { id: "share", label: "Share", icon: <ShareIcon />, onSelect: share },
    { id: "delete", label: "Delete", icon: <BinIcon />, danger: true, onSelect: remove },
  ]}
>
  {(photo) => <img src={photo.src} alt="" />}
</Selection>`}</Code>
      <p className={p}>
        The whole of an item is one checkbox, so keep links and buttons out of it. Load the <C>thumb</C> pictures
        eagerly, or the first flight may be an empty card.
      </p>

      <h3 className={h3}>After an action</h3>
      <p className={p}>
        The items stay picked, unless they are gone from <C>items</C>. To clear them, keep track of the picked keys
        yourself.
      </p>
      <Code>{`const [picked, setPicked] = useState<string[]>([]);

<Selection
  selected={picked}
  onSelectedChange={setPicked}
  actions={[{ id: "share", label: "Share", onSelect: (keys) => { share(keys); setPicked([]); } }]}
  …
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "T[]", children: "The things to pick from, in order." },
          { name: "keyOf", type: "(item: T) => string", children: "A key of its own for each item." },
          { name: "nameOf", type: "(item: T) => string", children: "An item's name for screen readers." },
          { name: "label", type: "string", children: "The group's name for screen readers." },
          {
            name: "actions",
            type: "{ id, label, icon?, onSelect, danger? }[]",
            children: "The toolbar's buttons. onSelect gets the picked keys, in the order they were picked.",
          },
          { name: "children", type: "(item: T, picked: boolean) => ReactNode", children: "Draws an item." },
          {
            name: "thumb",
            type: "(item: T) => ReactNode",
            default: "the name's first letter",
            children: "The small picture that flies to the pile.",
          },
          { name: "columns", type: "number", default: "as many as fit", children: "How many lie side by side." },
          { name: "defaultSelected", type: "string[]", default: "none", children: "The keys to start with." },
          {
            name: "selected",
            type: "string[]",
            optional: true,
            children: "The picked keys, if you keep track of them yourself.",
          },
          {
            name: "onSelectedChange",
            type: "(keys: string[]) => void",
            optional: true,
            children: "Called with all the picked keys when they change.",
          },
          {
            name: "countOf",
            type: "(n: number) => string",
            default: '"3 selected"',
            children: "Says how many are picked.",
          },
          {
            name: "clearLabel",
            type: "string",
            default: '"Clear selection"',
            children: "Name of the button that clears.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-selection-colour", light: "#262421", dark: "#eae7df", children: "Toolbar, ring and tick." },
          { name: "--anwyn-selection-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the toolbar." },
          {
            name: "--anwyn-selection-quiet",
            light: "#fbfaf6 at 12%",
            dark: "#1b1a17 at 10%",
            children: "Behind a button you point at.",
          },
          { name: "--anwyn-selection-danger", light: "#e08a72", dark: "#a8452f", children: "A danger action." },
          {
            name: "--anwyn-selection-shadow",
            light: "#262421 at 28%",
            dark: "black at 50%",
            children: "The toolbar's shadow.",
          },
          { name: "--anwyn-selection-empty", light: "#fff", dark: "#fff", children: "The circle before it's picked." },
          {
            name: "--anwyn-selection-shade",
            light: "#1b1a17 at 30%",
            dark: "#1b1a17 at 30%",
            children: "Inside that circle.",
          },
          { name: "--anwyn-selection-radius", light: "1rem", dark: "1rem", children: "A tile's corners." },
          { name: "--anwyn-selection-gap", light: "0.75rem", dark: "0.75rem", children: "Between tiles." },
          {
            name: "--anwyn-selection-columns",
            light: "as many as fit",
            dark: "as many as fit",
            children: "The grid's columns, to change them by screen size.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Every item is a real checkbox: Tab moves between them and Space picks. Control or Command with A picks all, and
        Escape clears. The toolbar is one stop, with arrow keys between its buttons, and can&apos;t be reached while it
        is down. The count is read out as it changes. If the toolbar goes down while you are on it, the focus returns to
        the items.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing flies. The ring, the pile and the toolbar are simply there.</p>
      <PhotoCredits
        files={[
          "p1018.jpg",
          "p1050.jpg",
          "p15.jpg",
          "p1015.jpg",
          "p10.jpg",
          "p1039.jpg",
          "p29.jpg",
          "p28.jpg",
          "p1043.jpg",
        ]}
      />
    </DocPage>
  );
}
