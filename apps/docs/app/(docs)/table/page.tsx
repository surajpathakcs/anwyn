import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TableDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "table") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Table">
        Sort a column and the rows travel to their new places. Choose a few, with Shift for a run of them.
      </DocHeader>

      <TableDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It is a real table. Neighbouring chosen rows share one soft band, the first column stays put when you scroll
        sideways, and column edges can be dragged. In a narrow space each row becomes a card.
      </p>

      <Blueprint slug="table">Two rows changing places, two chosen rows in one band.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="table" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Table } from "anwyn/table";
import "anwyn/table.css";

<Table
  caption="Bookings"
  rows={bookings}
  keyOf={(b) => b.id}
  columns={[
    { id: "guest", header: "Guest", sortable: true },
    { id: "total", header: "Total", sortable: true, align: "end" },
  ]}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "columns",
            type: "{ id, header, cell?, value?, align?, sortable?, width? }[]",
            children: "The columns.",
          },
          { name: "rows", type: "Row[]", children: "The data." },
          { name: "keyOf", type: "(row) => string | number", children: "A lasting key for each row." },
          { name: "caption", type: "string", children: "Says what the table is." },
          { name: "sort, defaultSort", type: "{ column, direction } | null", default: "null", children: "The order." },
          { name: "onSortChange", type: "(sort) => void", optional: true, children: "Called when the order changes." },
          { name: "selectable", type: "boolean", default: "false", children: "Adds checkboxes." },
          { name: "selected, defaultSelected", type: "string[]", optional: true, children: "Chosen keys." },
          { name: "onSelectedChange", type: "(keys) => void", optional: true, children: "Called on each choice." },
          { name: "actions", type: "(rows, clear) => ReactNode", optional: true, children: "Buttons for chosen rows." },
          { name: "empty", type: "ReactNode", optional: true, children: "Shown with no rows." },
          { name: "loading", type: "boolean", default: "false", children: "Dims the rows, or shows bars." },
          { name: "stickyHeader", type: "boolean", default: "false", children: "Keeps the headers in view." },
          { name: "onRowPress", type: "(row) => void", optional: true, children: "Called when a row is pressed." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-table-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-table-paper", light: "#fbfaf6", dark: "#1b1a17", children: "Behind pinned cells." },
          { name: "--anwyn-table-quiet", light: "#6a665e", dark: "#a19d94", children: "Headers and labels." },
          { name: "--anwyn-table-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The band." },
          { name: "--anwyn-table-height", light: "24em", dark: "24em", children: "Height with a sticky header." },
        ]}
      />
      <p className={p}>
        Pinned cells are opaque, so set <C>--anwyn-table-paper</C> to your page&apos;s background.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Headers that sort are buttons, and the sorted one says which way. Each column edge takes focus, and the left and
        right arrows move it.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Rows and the band change at once.</p>
    </DocPage>
  );
}
