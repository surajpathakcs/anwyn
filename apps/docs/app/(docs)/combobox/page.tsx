import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ComboboxDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "combobox") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Combobox">
        Type to find it, then pick it, and watch the words go to the field. Pick several quickly: each one lands.
      </DocHeader>

      <ComboboxDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The words of the row you choose lift out of the list and settle in the field, and the other tags make room.
      </p>
      <p className={p}>
        Typing pays no heed to capitals or accents, wants every word you type, and puts the closest first. The letters
        it found are drawn darker.
      </p>

      <Blueprint slug="combobox">A word on its way from its row to its tag.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="combobox" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Combobox, MultiCombobox } from "anwyn/combobox";
import "anwyn/combobox.css";

<Combobox label="Guest" name="guest" options={[{ value: "iona", label: "Iona MacLeod", detail: "Loft" }]} />

<MultiCombobox label="What do you need?" options={things} max={5} onValueChange={setThings} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "options",
            type: "{ value, label, detail?, icon?, group?, keywords?, disabled? }[]",
            children: "What can be chosen. keywords are found too, and never shown.",
          },
          { name: "label", type: "string", children: "Shown above the field, and its name." },
          {
            name: "placeholder",
            type: "string",
            optional: true,
            children: "Shown while nothing is chosen or typed.",
          },
          {
            name: "value",
            type: "string, or string[]",
            optional: true,
            children: "The chosen value or values. An empty string is none.",
          },
          {
            name: "defaultValue",
            type: "string, or string[]",
            default: "none",
            children: "What to start with, and to go back to on a form reset.",
          },
          {
            name: "onValueChange",
            type: "(value) => void",
            optional: true,
            children: "Called with the value, or all of them.",
          },
          { name: "max", type: "number", optional: true, children: "MultiCombobox only: the most that can be chosen." },
          {
            name: "onSearch",
            type: "(text: string) => void",
            optional: true,
            children: "You do the searching. The options are shown as given.",
          },
          { name: "loading", type: "boolean", default: "false", children: "A quiet line, and the old rows dimmed." },
          {
            name: "onCreate",
            type: "(text: string) => void",
            optional: true,
            children: 'Offers Add "text" when no label equals what you typed.',
          },
          { name: "name", type: "string", optional: true, children: "In a form: a hidden input for each value." },
          { name: "required", type: "boolean", default: "false", children: "The form can't be sent while empty." },
          { name: "disabled", type: "boolean", default: "false", children: "Nothing can be changed." },
          { name: "message", type: "string", optional: true, children: "An error, under the field." },
          {
            name: "labels",
            type: "{ empty, results, add, remove, clear, open, chosen, removed, added, required }",
            optional: true,
            children: "Your own words, any of them.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-combobox-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-combobox-quiet", light: "#6a665e", dark: "#a19d94", children: "Quieter words." },
          {
            name: "--anwyn-combobox-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "The field and the highlight.",
          },
          { name: "--anwyn-combobox-tag", light: "#262421 at 13%", dark: "#eae7df at 18%", children: "Tags." },
          {
            name: "--anwyn-combobox-edge",
            light: "#262421 at 16%",
            dark: "#eae7df at 20%",
            children: "The field's hairline.",
          },
          { name: "--anwyn-combobox-paper", light: "#fdfcfa", dark: "#2a2926", children: "The list." },
          { name: "--anwyn-combobox-error", light: "#a8452f", dark: "#e08a72", children: "The message." },
          { name: "--anwyn-combobox-radius", light: "0.875em", dark: "0.875em", children: "Field and list." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It follows the combobox pattern. Typing, a press or the down arrow opens the list; the arrows move, Page Up and
        Page Down by eight, Enter chooses, Escape closes and pressed again empties the text, and Tab leaves without
        choosing. Home and End stay with the text.
      </p>
      <p className={p}>
        With several, Backspace in an empty field marks the last tag and again takes it out. The arrow at the start of
        the text goes into the tags, where <C>Delete</C> or <C>Backspace</C> removes one and any letter goes back to
        typing. The number of results, and what was added or removed, is said politely.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing travels, glides or fades. What you choose is simply there.</p>
    </DocPage>
  );
}
