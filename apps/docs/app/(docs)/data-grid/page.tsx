import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, Table, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { DataGridDemo, ManyRows } from "./demo";

const piece = pieces.find((x) => x.slug === "data-grid") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Data grid">
        A spreadsheet&apos;s hands on your own data. Type over a rate, paste a block from Excel, drag the corner to
        fill, and undo it all. Each save shows where it happens.
      </DocHeader>

      <Views slug="data-grid">
        <DataGridDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Typing replaces a cell, F2 or Enter opens it, Escape puts it back. Copy and paste work with Excel, Sheets and
        Numbers. One value pasted on a selection fills it, and a block repeats where it fits exactly. The corner fills:
        a clear series of numbers or dates goes on, anything else repeats.
      </p>
      <p className={p}>
        What can&apos;t be read is refused in its own cell, with the reason, and the rest goes in. The refused text is
        kept: open the cell to put it right. Rows and columns past the edge are never added, and it says how many
        didn&apos;t fit.
      </p>
      <p className={p}>
        A changed cell carries a small dot while it&apos;s being saved. If that fails it goes back, says why, and offers
        another go. A row changed from outside glows for a moment. It never moves the selection, nor what you&apos;re
        typing.
      </p>

      <Blueprint slug="data-grid">
        A change is shown at once, laid over your row. It&apos;s taken away when your row has it, or when it&apos;s
        refused.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="data-grid" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { DataGrid } from "anwyn/data-grid";
import "anwyn/data-grid.css";

const columns = [
  { id: "name", header: "Room" },
  { id: "may", header: "May", kind: "number" },
  { id: "open", header: "To let", kind: "check" },
];

<DataGrid
  label="Rates"
  columns={columns}
  rows={rooms}
  keyOf={(room) => room.id}
  onChange={async (changes) => {
    // One act: [{ key, column, from, to }, …]
    await save(changes);
    setRooms((now) => withChanges(now, changes));
  }}
/>`}</Code>
      <p className={p}>
        Keep <C>columns</C> outside your component, or in a <C>useMemo</C>: new ones each time draw every row again.
        Sorting and filtering are yours. Hand over other <C>rows</C> and the selection follows its own.
      </p>

      <h2 className={h2}>Saving</h2>
      <p className={p}>
        Your rows are the truth. The grid shows something else only while an edit is on its way, or waits to be sent.
        Return a promise from <C>onChange</C>, and put the changes in your rows before it settles: from then on
        they&apos;re shown as they are. If you fetch them again after a save, wait for that too, or the old value is
        seen for a moment. Rejected, a cell goes back to what your row holds, with your error&apos;s message as the
        reason, and what was typed is kept. If its row is filtered out, the mark is there when it&apos;s back.
      </p>
      <p className={p}>
        A cell has one save under way at a time. Change it again meanwhile and that waits its turn, so an old answer
        can&apos;t undo a newer one. An act is saved or refused whole: to take part of a paste, resolve, and leave the
        others out of your rows. After 15 seconds without an answer the next is sent anyway, and the late answer no
        longer counts here.
      </p>
      <p className={p}>
        Take the grid off the page, and what&apos;s being typed is put in, and what waits is still sent, each in its
        turn. So <C>onChange</C> may be called after that. If the page itself is left while something isn&apos;t saved,
        the browser asks first. Should they leave all the same, what waits is sent at once, but a browser drops an
        ordinary request as a page closes: send with <C>{"fetch(url, { keepalive: true })"}</C>. A link in your app that
        doesn&apos;t load a new page isn&apos;t held back. Your saves go on.
      </p>
      <p className={p}>
        Undo calls <C>onChange</C> with the reverse. Undo something that&apos;s still being saved and the reverse is
        sent once it has been, or not at all if it was refused. A cell that someone has changed since is left alone, and
        it says so. If a row isn&apos;t there, or is locked, nothing is undone until it&apos;s back, so that an older
        act is never undone in its place.
      </p>

      <h2 className={h2}>Kinds of column</h2>
      <Table
        head={["kind", "Your value", "What can be typed or pasted"]}
        rows={[
          [<C key="k">text</C>, "string", "Anything. Alt with Enter starts a new line."],
          [<C key="k">number</C>, "number or null", "As the locale writes them: 1,234.50, 1 234, £80, (12), 12.5%"],
          [<C key="k">date</C>, '"2026-12-24" or null', "24/12/2026, 24 Dec, Dec 24th 2026, 2026-12-24"],
          [<C key="k">choice</C>, "an option's value, or null", "An option's label. A list opens as you type."],
          [<C key="k">check</C>, "boolean", "Yes, no, true, false, 1, 0. Space ticks it."],
        ]}
      />
      <Code>{`{
  id: "rate",
  header: "Rate",
  kind: "number",
  format: (value) => (value === null ? "" : pounds.format(value)), // shown; the plain number is copied
  editable: (room) => !room.locked,
  check: (value) => (value < 40 ? "Below what the room costs" : undefined),
}`}</Code>

      <h2 className={h2}>Many rows</h2>
      <p className={p}>Only the rows in view, and a few more, are in the page. Here are fifty thousand.</p>
      <ManyRows />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "Its name for screen readers." },
          { name: "columns", type: "GridColumn[]", children: "What's in a row. See below." },
          { name: "rows", type: "Row[]", children: "Your rows, in the order you want them." },
          {
            name: "keyOf",
            type: "(row) => string | number",
            children: "A key for each row that stays the same. Rows that share one can't be edited.",
          },
          {
            name: "onChange",
            type: "(changes: { key, column, from, to }[]) => unknown",
            optional: true,
            children: "Every change of one act. May return a promise. Without it nothing can be edited.",
          },
          {
            name: "onWidthsChange",
            type: "(widths: Record<string, number>) => void",
            optional: true,
            children: "The widths of the columns that were changed, by id. Give them back as width.",
          },
          { name: "empty", type: "ReactNode", default: '"Nothing here yet"', children: "Shown with no rows." },
          { name: "locale", type: "string", default: "the page's", children: "How numbers and dates are written." },
          { name: "labels", type: "Partial<DataGridLabels>", optional: true, children: "What it says." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element. A column has:</p>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Names the column in each change." },
          { name: "header", type: "string", children: "What heads it." },
          { name: "value", type: "(row) => GridValue", default: "row[id]", children: "What a row holds here." },
          {
            name: "kind",
            type: '"text" | "number" | "date" | "choice" | "check"',
            default: '"text"',
            children: "How it's typed, pasted, filled and drawn.",
          },
          { name: "options", type: "{ value, label }[]", optional: true, children: "For a choice." },
          { name: "format", type: "(value, row) => ReactNode", optional: true, children: "Draws the value your way." },
          { name: "editable", type: "boolean | (row) => boolean", default: "true", children: "May it be changed?" },
          {
            name: "check",
            type: "(value, row) => string?",
            optional: true,
            children: "Says what's wrong with a value.",
          },
          { name: "width", type: "number", default: "72 to 160, by kind", children: "Pixels, growing with the text." },
          { name: "pinned", type: "boolean", default: "the first only", children: "Stays in view sideways." },
          { name: "align", type: '"start" | "end"', default: "end for numbers", children: "Which side it keeps to." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-grid-row",
            light: "2.5em",
            dark: "2.5em",
            children: "A row's height. 44px or more on touch.",
          },
          {
            name: "--anwyn-grid-height",
            light: "min(34em, 72svh)",
            dark: "min(34em, 72svh)",
            children: "The tallest it gets before it scrolls. Any height you set on it works too.",
          },
          { name: "--anwyn-grid-paper", light: "#ffffff", dark: "#1e1e1e", children: "The ground." },
          { name: "--anwyn-grid-ink", light: "#171717", dark: "#ededed", children: "Words." },
          {
            name: "--anwyn-grid-quiet",
            light: "#666666",
            dark: "#a1a1a1",
            children: "Headers, and what can't be changed.",
          },
          { name: "--anwyn-grid-head", light: "#f4f4f4", dark: "#262626", children: "Behind the headers." },
          { name: "--anwyn-grid-line", light: "#171717 at 10%", dark: "#ededed at 11%", children: "Lines." },
          {
            name: "--anwyn-grid-shade",
            light: "#282014 at 22%",
            dark: "#000000 at 60%",
            children: "Under what's open.",
          },
          {
            name: "--anwyn-grid-mark",
            light: "#3f6b4f",
            dark: "#8fbf9c",
            children: "The selection's edge, and saving.",
          },
          { name: "--anwyn-grid-tint", light: "#3f6b4f at 10%", dark: "#8fbf9c at 13%", children: "What's selected." },
          {
            name: "--anwyn-grid-news",
            light: "#d6aa4a at 32%",
            dark: "#e0b864 at 26%",
            children: "A change from outside.",
          },
          { name: "--anwyn-grid-bad", light: "#a8452f", dark: "#e08a72", children: "What was refused." },
        ]}
      />
      <p className={p}>It needs a height to scroll in. Without one, every row would be drawn.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a <C>grid</C> with one tab stop. The cell with the keys holds a real field, so a screen reader reads
        its column, value and place, and any keyboard or input method can write in it. Refusals, pastes and the size of
        a selection are said. On a Mac, Command does what Control does here.
      </p>
      <Table
        head={["Key", "What it does"]}
        rows={[
          ["Arrows, Page Up, Page Down, Home, End", "Move. With Shift they select, with Control they go to the edge."],
          ["Control A, Control Space, Shift Space", "Select everything, the column, the row."],
          ["Tab, Enter", "Go through a selection. While typing, take it and go on across or down."],
          ["Any letter, F2 or Enter", "Type over a cell, or open it."],
          ["Control Enter", "While typing, puts it in every selected cell."],
          ["Delete", "Clears."],
          ["Control C, X, V, D, R", "Copy, cut, paste, fill down, fill across."],
          ["Control Z, Control Y", "Undo, redo. After a refusal, redo tries again."],
          ["Alt Shift with left or right", "Makes the column narrower or wider. With Enter it fits what's in view."],
          ["Escape, then Tab", "Leaves the grid. Tab also goes past one you haven't used."],
        ]}
      />
      <p className={p}>
        With a finger, a swipe scrolls, a tap selects, and a second tap opens. Two handles stretch the selection, and
        the buttons below copy, paste, clear and undo. Filling by the corner is for the mouse: copy one cell and paste
        it on several instead.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The saving dot stays still, and a change from outside keeps its colour for a moment rather than fading. Nothing
        else moves.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        One block can be selected, not several. All rows are the same height, and all columns are drawn, so it&apos;s
        for many rows rather than hundreds of columns. There are no formulas. A link or button you draw in a cell needs{" "}
        <C>tabIndex={"{-1}"}</C>: Enter on the cell presses it, if the cell can&apos;t be edited.
      </p>
    </DocPage>
  );
}
