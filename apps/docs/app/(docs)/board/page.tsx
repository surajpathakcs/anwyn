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
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BoardDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "board") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Board">
        You carry a card, and the board makes room. Take one across to another column, or lift it with the space bar.
      </DocHeader>

      <BoardDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        With a mouse the whole card can be taken; a click on something inside it is still a click. With a finger, hold
        for a moment first, so that scrolling stays scrolling. A gap opens where the card would land, and it flies there
        with the speed you let it go at. Escape, or a drop outside, sends it home.
      </p>
      <p className={p}>
        Near an edge the board or a column scrolls. If you move a card to another column yourself, it glides there too.
      </p>

      <Blueprint slug="board">The others step aside by the height of the card in hand.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="board" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Board } from "anwyn/board";
import "anwyn/board.css";

const [columns, setColumns] = useState(spring);

<Board
  label="Getting ready for spring"
  columns={columns}
  onChange={setColumns}
  keyOf={(job) => job.id}
  nameOf={(job) => job.title}
>
  {(job) => <p>{job.title}</p>}
</Board>`}</Code>
      <p className={p}>
        <C>onChange</C> gets the new columns and what moved. Leave <C>columns</C> as they were and the card goes back.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "columns", type: "{ id, title, cards, limit? }[]", children: "The columns and their cards." },
          {
            name: "onChange",
            type: "(columns, { card, from, to, index }) => void",
            children: "Called when a card is moved.",
          },
          { name: "keyOf", type: "(card) => string", children: "A key, unique across the board." },
          { name: "nameOf", type: "(card) => string", children: "The card's name for screen readers." },
          { name: "children", type: "(card) => ReactNode", children: "Draws what's on a card." },
          { name: "label", type: "string", children: "The board's name for screen readers." },
          {
            name: "onAdd",
            type: "(column: string) => void",
            optional: true,
            children: "Shows Add under each column.",
          },
          { name: "empty", type: "ReactNode", default: '"Nothing here"', children: "Shown in an empty column." },
          { name: "words", type: "BoardWords", optional: true, children: "What it says, for translating." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-board-column", light: "18em", dark: "18em", children: "A column's width, 85% at most." },
          {
            name: "--anwyn-board-height",
            light: "min(36em, 80svh)",
            dark: "min(36em, 80svh)",
            children: "A column's height before it scrolls.",
          },
          { name: "--anwyn-board-pad", light: "0.25em", dark: "0.25em", children: "Around the cards in a column." },
          { name: "--anwyn-board-paper", light: "#ffffff", dark: "#262523", children: "A card." },
          { name: "--anwyn-board-ink", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-board-quiet", light: "#6a665e", dark: "#a19d94", children: "Counts and Add." },
          { name: "--anwyn-board-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "A column." },
          { name: "--anwyn-board-edge", light: "#262421 at 10%", dark: "#eae7df at 10%", children: "A card's edge." },
          {
            name: "--anwyn-board-shade",
            light: "#282014 at 26%",
            dark: "#000000 at 65%",
            children: "Under a lifted card.",
          },
          { name: "--anwyn-board-error", light: "#a8452f", dark: "#e08a72", children: "A count over its limit." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each card is one tab stop. The arrows go from card to card. Space lifts a card, the arrows then move it, space
        or enter puts it down and escape puts it back. Moving to another card or elsewhere puts it down where it is.
        Each step is said politely, such as &quot;Paint the gate, Doing, 2 of 4&quot;, and focus stays with the card.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>A carried card follows the pointer without lifting or leaning. Everything else moves at once.</p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
