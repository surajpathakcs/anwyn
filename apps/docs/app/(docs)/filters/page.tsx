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
import { FiltersDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "filters") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Filters">
        A filter reads as a sentence. Press any word of it to change it. Press Add filter and type &ldquo;har&rdquo;, or
        a price.
      </DocHeader>

      <FiltersDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        One list does it all: the field, then how it&apos;s meant, then the value, without closing in between. The
        sentence is written in the row as you go. Typing at the start also finds the value itself, so &ldquo;loft&rdquo;
        offers &ldquo;Room is Loft&rdquo;. Or type the sentence: &ldquo;price at most 200&rdquo;, &ldquo;room is not
        loft&rdquo;, &ldquo;80k&rdquo;, &ldquo;8 jan&rdquo;. It goes by your labels and the locale, and a day without a
        year is the nearest one.
      </p>
      <p className={p}>
        A second room is added to the first, since no booking is in two. Removing one closes the gap. Clear takes them
        all, and offers to undo it. On a phone the row goes sideways and the list comes up from below.
      </p>

      <Blueprint slug="filters">The words of one filter, and the list under the word that was pressed.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="filters" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Filters, matches, type Filter } from "anwyn/filters";
import "anwyn/filters.css";

const fields = [
  { id: "room", label: "Room", kind: "choice", options: rooms },
  { id: "guest", label: "Guest", kind: "text" },
  { id: "arrives", label: "Arrives", kind: "date" },
  { id: "price", label: "Price", kind: "number", unit: "£" },
  { id: "paid", label: "Paid", kind: "yes" },
] as const;

const [filters, setFilters] = useState<Filter[]>([]);

<Filters search fields={fields} value={filters} onValueChange={setFilters} />
{bookings.filter((booking) => matches(booking, filters)).map(...)}`}</Code>
      <p className={p}>
        <C>matches</C> looks in a row under the field&apos;s id. Give it a third argument,{" "}
        <C>(row, field) =&gt; value</C>, when your rows are made otherwise. A Date or a timestamp counts as the day it
        falls on where the code runs: in a browser that&apos;s the visitor&apos;s own day, on a server the
        server&apos;s. A day such as <C>2026-12-23</C> is that day everywhere.
      </p>

      <h3 className={h3}>In the address</h3>
      <p className={p}>
        <C>toSearchParams</C> writes filters as <C>room=is.loft.garden&amp;price=least.80</C>, and{" "}
        <C>fromSearchParams</C> reads them back. Whatever doesn&apos;t fit your fields is left out, so an address that
        was mistyped or made up does no harm, and so is all after the first hundred. The search box is <C>q</C>, so
        don&apos;t call a field that. Both are for code that runs in the browser or in a client component.
      </p>
      <Code>{`const [filters, setFilters] = useState(() => fromSearchParams(searchParams, fields));

const change = (next: Filter[]) => {
  setFilters(next);
  window.history.replaceState(null, "", \`?\${toSearchParams(next)}\`);
};`}</Code>

      <h3 className={h3}>Options from a server</h3>
      <p className={p}>
        Give <C>options</C> a function. It&apos;s asked as you type, and told by its signal when an answer is no longer
        wanted. Late answers are dropped. What has no value and label is left out. A failure, or twelve seconds of
        silence, says so and offers another go.
      </p>
      <Code>{`{
  id: "guest",
  label: "Guest",
  kind: "choice",
  options: async (query, signal) => {
    const answer = await fetch(\`/api/guests?q=\${encodeURIComponent(query)}\`, { signal });
    if (!answer.ok) throw new Error("No answer");
    return answer.json(); // [{ value: "g-31", label: "Morag Sinclair" }]
  },
}`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "fields", type: "FilterField[]", children: "What can be filtered by, in the order it's offered." },
          {
            name: "value",
            type: "Filter[]",
            optional: true,
            children: "The filters, if you keep track of them yourself.",
          },
          { name: "defaultValue", type: "Filter[]", default: "none", children: "The filters to start with." },
          {
            name: "onValueChange",
            type: "(value: Filter[]) => void",
            optional: true,
            children: "Called with all of them at each change. Never with one that's half written.",
          },
          {
            name: "search",
            type: "boolean",
            default: "false",
            children: 'A search box first in the row. What\'s typed is a filter whose field is "".',
          },
          {
            name: "locale",
            type: "string",
            default: "the page's",
            children: 'How days and numbers are written, such as "en-US".',
          },
          {
            name: "labels",
            type: "Partial<FiltersLabels>",
            optional: true,
            children: "Any of the words it shows or says.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root, and so do className, style and ref.</p>
      <p className={p}>
        A filter is <C>{'{ id: "room-1", field: "room", is: "is", value: ["loft"] }'}</C>. These go together:
      </p>
      <Table
        head={["Kind", "Verbs", "Value"]}
        rows={[
          [<C key="k">choice</C>, "is, not", "A list of values."],
          [<C key="k">text</C>, "has, lacks, is", "Words. Capitals and accents don't count."],
          [<C key="k">number</C>, "least, most, between, is", "A number, or two. The ends are included."],
          [<C key="k">date</C>, "is, after, before, between", 'A day such as "2026-12-23", or two.'],
          [<C key="k">yes</C>, "is, not", "null"],
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-filters-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-filters-quiet", light: "#6a665e", dark: "#a19d94", children: "Verbs, signs and counts." },
          {
            name: "--anwyn-filters-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "Behind a filter, and the row the keys are on.",
          },
          {
            name: "--anwyn-filters-hover",
            light: "#262421 at 8%",
            dark: "#eae7df at 10%",
            children: "Behind the word that's pointed at.",
          },
          {
            name: "--anwyn-filters-edge",
            light: "#262421 at 16%",
            dark: "#eae7df at 20%",
            children: "Around the search box and the button that adds.",
          },
          { name: "--anwyn-filters-paper", light: "#fdfcfa", dark: "#2a2926", children: "The list and that button." },
          { name: "--anwyn-filters-ink", light: "#fbfaf6", dark: "#1b1a17", children: "The number of a chosen day." },
          { name: "--anwyn-filters-radius", light: "0.75em", dark: "0.75em", children: "The corners." },
          { name: "--anwyn-filters-ring", light: "the words", dark: "the words", children: "The focus outline." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The row is a toolbar with one stop for the Tab key. Each filter is a group named by its sentence. The focus
        stays in the line you type in while the list changes under it, and goes back to the word that opened it. When a
        filter goes, its neighbour has the focus. Changes are said once they have happened.
      </p>
      <Table
        head={["Key", "Does"]}
        rows={[
          ["Left, Right, Home, End", "Walk the words of the row."],
          ["Enter, Space", "Open the list of a word."],
          ["Any letter on Add filter", "Opens the list with it typed."],
          ["Delete, Backspace on a word", "Removes that filter."],
          ["Backspace on Add filter", "Marks the last filter, then removes it."],
          ["Ctrl Z", "Brings back what was just removed."],
          ["Backspace in an empty line", "Goes back a step."],
          ["Escape", "Closes the list. A dialog around it stays open."],
        ]}
      />

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Filters and the list come, go and move at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        A filter from the address knows only the value of an option. When the options come from a server, it asks once
        for those of an empty search to learn the name. If it isn&apos;t among them, the value itself is shown.
      </p>
      <p className={p}>
        You may refuse a change by not passing it back. If your app has always answered at once, that&apos;s known for a
        refusal straight away. Otherwise it may only be late, so for a second the next change still counts on it.
      </p>
      <p className={p}>
        A list of more than a hundred options draws only those in view, each on one line. Long names are cut short
        there.
      </p>
    </DocPage>
  );
}
