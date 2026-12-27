import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { DataTableDemo, LoadDemo, ManyDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "data-table") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Data table">
        Search, filter, order, page and choose, in one component. Filter by a room, then choose all of what is left.
      </DocHeader>

      <div className="my-10">
        <Views slug="data-table">
          <DataTableDemo />
        </Views>
      </div>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Give it your rows and say which columns can be filtered. It works out the choices, counts them, and shows each
        filter that is set above the table. Chosen rows stay chosen on other pages. On a phone each row becomes a card.
      </p>
      <p className={p}>
        For cells people type in, use the Data grid. For a short list with nothing to search, use the Table.
      </p>

      <Blueprint slug="data-table">What is drawn, and what only takes up room.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="data-table" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { DataTable } from "anwyn/data-table";
import "anwyn/data-table.css";

<DataTable
  caption="Bookings"
  rows={bookings}
  keyOf={(booking) => booking.id}
  columns={[
    { id: "guest", header: "Guest" },
    { id: "room", header: "Room", filter: "choice" },
    { id: "arrives", header: "Arrives", filter: "date" },
    { id: "total", header: "Total", filter: "number", align: "end" },
  ]}
  search
  pageSize={25}
/>`}</Code>

      <h2 className={h2}>A very long list</h2>
      <p className={p}>
        Leave out <C>pageSize</C> and the rows are one list in a box that scrolls. Only those in view are in the page,
        so a hundred thousand scroll like twenty.
      </p>
      <div className="my-10">
        <ManyDemo />
      </div>

      <h2 className={h2}>Rows on a server</h2>
      <p className={p}>
        Give it <C>load</C> in place of <C>rows</C>. It is asked for the part that is looked at, waits until typing
        stops, and drops answers that come too late. If one fails, it offers another try.
      </p>
      <div className="my-10">
        <LoadDemo />
      </div>
      <Code>{`<DataTable
  caption="Bookings"
  keyOf={(booking) => booking.id}
  columns={columns}
  load={async ({ search, filters, sort, offset, limit }, signal) => {
    const answer = await fetch("/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ search, filters, sort, offset, limit }),
      signal,
    });
    if (!answer.ok) throw new Error("No bookings");
    return answer.json(); // { rows, total }
  }}
  search
  pageSize={25}
/>`}</Code>
      <p className={p}>
        On the server, check that <C>sort.column</C> and the names in <C>filters</C> are columns you know, and keep{" "}
        <C>limit</C> small. They come from the browser, so anyone can send anything.
      </p>

      <h2 className={h2}>Keep what was set</h2>
      <p className={p}>
        The search, filters, order, page and hidden columns are one plain object. Keep it, or put it in the address.
      </p>
      <Code>{`const [view, setView] = useState({
  search: "",
  filters: { room: { kind: "choice", values: ["Loft"] } },
  sort: { column: "arrives", direction: "desc" },
  page: 1,
  hidden: ["nights"],
});

<DataTable view={view} onViewChange={setView} ... />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "columns", type: "DataTableColumn[]", children: "The columns. See below." },
          { name: "rows", type: "Row[]", optional: true, children: "All the rows, if they are in the browser." },
          { name: "loading", type: "boolean", default: "false", children: "The rows are still on their way." },
          {
            name: "load",
            type: "(query, signal) => Promise<{ rows, total }>",
            optional: true,
            children: "Fetches some of the rows, if they are on a server.",
          },
          { name: "first", type: "{ rows, total }", optional: true, children: "What load would answer first." },
          { name: "version", type: "string | number", optional: true, children: "Change it to fetch again." },
          { name: "keyOf", type: "(row) => string | number", children: "A lasting key for each row." },
          { name: "caption", type: "string", children: "Says what the table is." },
          { name: "search", type: "boolean", default: "false", children: "Adds a search box." },
          { name: "pageSize", type: "number", optional: true, children: "Rows to a page. Without it, one long list." },
          { name: "view, defaultView", type: "DataTableView", optional: true, children: "What the reader has set." },
          { name: "onViewChange", type: "(view) => void", optional: true, children: "Called when any of it changes." },
          { name: "selectable", type: "boolean", default: "false", children: "Adds checkboxes." },
          { name: "selected, defaultSelected", type: "string[]", optional: true, children: "Chosen keys." },
          { name: "onSelectedChange", type: "(keys) => void", optional: true, children: "Called on each choice." },
          { name: "actions", type: "(keys, clear) => ReactNode", optional: true, children: "Buttons for chosen rows." },
          { name: "onRowPress", type: "(row) => void", optional: true, children: "Called when a row is pressed." },
          { name: "tools", type: "ReactNode", optional: true, children: "Your own buttons above the table." },
          { name: "empty", type: "ReactNode", default: '"Nothing here yet"', children: "Shown with no rows at all." },
          { name: "locale", type: "string", default: '"en-US"', children: "How numbers and days are written." },
          { name: "labels", type: "Partial<DataTableLabels>", optional: true, children: "Its words, to translate." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h3 className="mt-10 mb-4 text-lg font-medium">A column</h3>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Names the column, and the field it reads." },
          { name: "header", type: "string", children: "What heads it." },
          { name: "cell", type: "(row) => ReactNode", optional: true, children: "What it shows, on one line." },
          {
            name: "value",
            type: "(row) => string | number | null",
            default: "row[id]",
            children: "What it is ordered, searched and filtered by.",
          },
          {
            name: "filter",
            type: '"choice" | "text" | "number" | "date"',
            optional: true,
            children: "How it filters.",
          },
          { name: "options", type: "{ value, label? }[]", optional: true, children: "The choices. Needed with load." },
          { name: "sortable", type: "boolean", default: "true", children: "Whether its header orders the rows." },
          {
            name: "headerHidden",
            type: "boolean",
            optional: true,
            children: "Keeps the header for screen readers only. For a column of buttons.",
          },
          { name: "hideable", type: "boolean", optional: true, children: "Default true, except for the first." },
          { name: "align", type: '"start" | "center" | "end"', default: '"start"', children: "Use end for numbers." },
          { name: "width", type: "number", default: "160", children: "The width to start with, in pixels." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-data-table-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-data-table-quiet", light: "#6a665e", dark: "#a19d94", children: "Headers and labels." },
          { name: "--anwyn-data-table-paper", light: "#fbfaf6", dark: "#1b1a17", children: "Behind pinned cells." },
          { name: "--anwyn-data-table-raised", light: "#fdfcfa", dark: "#2a2926", children: "What opens." },
          { name: "--anwyn-data-table-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "Outlines." },
          { name: "--anwyn-data-table-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Fills." },
          { name: "--anwyn-data-table-danger", light: "#a8452f", dark: "#e08a72", children: "What went wrong." },
          { name: "--anwyn-data-table-row", light: "3em", dark: "3em", children: "A row's height." },
          { name: "--anwyn-data-table-height", light: "32em", dark: "32em", children: "A long list's height." },
          { name: "--anwyn-data-table-radius", light: "0.6em", dark: "0.6em", children: "Corners." },
        ]}
      />
      <p className={p}>
        Pinned cells are opaque, so set <C>--anwyn-data-table-paper</C> to your page&apos;s background.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a real table that says how many rows there are, even those not drawn. How many match is read out as you
        search. A long list takes focus, and the arrow and page keys scroll it. Escape closes a filter and gives the
        focus back.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Everything changes at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Keep <C>columns</C> and <C>keyOf</C> outside your component, or in <C>useMemo</C>: new ones on every render mean
        sorting again. Every row is one line and equally tall. The browser&apos;s own find only sees rows that are
        drawn, so give long lists <C>search</C>. Past about 300,000 rows, use <C>load</C> with pages.
      </p>
    </DocPage>
  );
}
