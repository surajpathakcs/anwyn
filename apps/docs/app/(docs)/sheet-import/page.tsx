import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { SheetImportDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "sheet-import") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Spreadsheet import">
        A guest house moves its bookings out of a spreadsheet. Bring a file of your own, or a messy one of ours, and
        correct it before anything is sent.
      </DocHeader>

      <Views slug="sheet-import">
        <SheetImportDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It reads Excel files, CSV, and cells pasted from a spreadsheet. Headings are matched by what they mean, so
        “E-mail address” finds <C>Email</C>, and titles above the table are skipped. Then only the rows that need a look
        are shown, with the numbers they have in the file.
      </p>
      <p className={p}>
        People can send the rows that are right and correct the others later. What your server refuses comes back to the
        same place, with the reason beside the cell.
      </p>

      <Blueprint slug="sheet-import">Only the rows that need a look.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="sheet-import" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { SheetImport } from "anwyn/sheet-import";
import "anwyn/sheet-import.css";

<SheetImport
  label="Import guests"
  columns={[
    { id: "name", name: "Name", required: true, also: ["Guest"] },
    { id: "email", name: "Email", kind: "email", required: true, unique: true },
    { id: "arrives", name: "Arrives", kind: "date" },
    { id: "room", name: "Room", kind: "choice", options: ["The Loft", "Shore Room"] },
  ]}
  onImport={saveGuests}
/>`}</Code>
      <p className={p}>
        <C>onImport</C> gets rows that are clean and typed: <C>{`{ name: "Ada", arrives: "2026-07-03" }`}</C>. Check
        them on your server as well, since anyone can call it. Send a long list in parts, and say how far you are:
      </p>
      <Code>{`async function saveGuests(rows, { progress, signal }) {
  const refused = {};
  for (let from = 0; from < rows.length; from += 500) {
    const answer = await post("/api/guests", rows.slice(from, from + 500), signal);
    for (const { index, column, reason } of answer.refused) {
      refused[from + index] = { [column]: reason };
    }
    progress((from + 500) / rows.length);
  }
  return refused; // { 12: { email: "Already a guest" } }
}`}</Code>
      <p className={p}>
        If it rejects, every row stays and is sent again on the next try. So a part that went through may arrive twice:
        have your server recognise it, by the email for example.
      </p>

      <h2 className={h2}>What it reads</h2>
      <p className={p}>
        <C>.xlsx</C> files are opened in the browser, and nothing is uploaded until people press Import. It takes the
        first sheet that isn&apos;t hidden, and the last result of each formula. Old <C>.xls</C> files and ones with a
        password are refused, with a line that says what to do.
      </p>
      <p className={p}>
        Numbers may be written <C>1,234.50</C> or <C>1.234,50</C>, with a currency or without. A day like{" "}
        <C>03/04/2026</C> is ambiguous, so say which comes first with <C>dates</C>. Days that don&apos;t exist, such as
        31 June, are pointed out.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "columns", type: "SheetColumn[]", children: "What you want to know about each row." },
          { name: "label", type: "string", children: "What is imported, for screen readers." },
          {
            name: "onImport",
            type: "(rows, { progress, signal }) => Promise<refused?>",
            children: "Gets the clean rows. Resolve with what was refused, if anything.",
          },
          { name: "maxRows", type: "number", default: "10000", children: "The most rows it takes." },
          { name: "dates", type: '"day-first" | "month-first"', default: '"day-first"', children: "For 03/04/2026." },
          { name: "locale", type: "string", default: '"en-US"', children: "How numbers are written on the screen." },
          { name: "labels", type: "Partial<SheetImportLabels>", optional: true, children: "The words it says." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>Each column:</p>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Its name in the rows you get." },
          { name: "name", type: "string", children: "What people see." },
          { name: "also", type: "string[]", optional: true, children: "Other headings that mean the same." },
          {
            name: "kind",
            type: '"text" | "number" | "date" | "email" | "choice" | "yes-no"',
            default: '"text"',
            children: "What it holds.",
          },
          { name: "options", type: "string[]", optional: true, children: "What a choice may be, in any case." },
          { name: "required", type: "boolean", default: "false", children: "It can't be empty." },
          { name: "unique", type: "boolean", default: "false", children: "No two rows may have the same." },
          { name: "check", type: "(value, row) => string?", optional: true, children: "Your own rule: what's wrong." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-sheet-import-color",
            light: "#262421",
            dark: "#eae7df",
            children: "Words, and the button.",
          },
          { name: "--anwyn-sheet-import-quiet", light: "#6a665e", dark: "#a19d94", children: "Quieter words." },
          { name: "--anwyn-sheet-import-paper", light: "#fbfaf6", dark: "#1b1a17", children: "Behind the choices." },
          { name: "--anwyn-sheet-import-line", light: "#262421 at 14%", dark: "#eae7df at 17%", children: "Lines." },
          {
            name: "--anwyn-sheet-import-bed",
            light: "#262421 at 5.5%",
            dark: "#eae7df at 8%",
            children: "Under the mouse.",
          },
          { name: "--anwyn-sheet-import-wrong", light: "#a03f29", dark: "#eb9d86", children: "What's wrong." },
          {
            name: "--anwyn-sheet-import-wrong-bed",
            light: "#a8452f at 9%",
            dark: "#e08a72 at 14%",
            children: "Behind a wrong cell.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Every cell is a field named by its column and row, and what&apos;s wrong is read with it. The count of rows that
        need a look is announced as it changes. Each step moves the focus to its title. On a phone, each row is a card.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing in it moves by itself.</p>
    </DocPage>
  );
}
