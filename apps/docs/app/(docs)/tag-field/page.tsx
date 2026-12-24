import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TagFieldDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "tag-field") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Tag field">
        Type an address and press Enter: the letters stay where they are, and a tag is drawn around them. Then walk back
        through the tags with the left arrow.
      </DocHeader>

      <TagFieldDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A tag is a thing in the line of your typing. The arrow keys walk from one to the next, Delete takes one out, and
        what you type goes in after the one you&apos;re on. Pressing Enter on a tag, or pressing the tag twice, turns it
        back into words to be changed in its place.
      </p>
      <p className={p}>
        A pasted list is cut at commas, semicolons, lines and the cells of a table, and what&apos;s in quotes is kept
        together. What <C>check</C> turns away stays in the field as text, with the reason beneath, and nothing you
        typed is lost. A tag that&apos;s there already gives a nod.
      </p>
      <p className={p}>
        Control Z, or Command Z, takes back each step, whether that was a letter, a tag taken out or a whole pasted
        list.
      </p>

      <Blueprint slug="tag-field">
        The bed is drawn around the words where they stand. The line waits after them.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="tag-field" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { TagField } from "anwyn/tag-field";
import "anwyn/tag-field.css";

<TagField label="What grows there" name="plants" defaultValue={["moss", "heather"]} />`}</Code>
      <p className={p}>
        <C>check</C> gives back the tag as it should be, or says what&apos;s wrong with it. An empty string drops it
        quietly.
      </p>
      <Code>{`<TagField
  label="Who gets it"
  name="to"
  inputMode="email"
  check={(tag) => (tag.includes("@") ? tag.toLowerCase() : { error: \`\${tag} isn't an address.\` })}
/>`}</Code>
      <p className={p}>With suggestions, a list opens under the field. Anything else can still be typed.</p>
      <Code>{`<TagField label="Walks" max={5} separators={["Enter"]} suggestions={["The Quiraing", "Neist Point"]} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          { name: "value", type: "readonly string[]", optional: true, children: "The tags, if you keep them." },
          { name: "defaultValue", type: "readonly string[]", default: "[]", children: "The tags to start with." },
          {
            name: "onValueChange",
            type: "(value: string[]) => void",
            optional: true,
            children: "Called with all the tags when one comes, goes or is changed.",
          },
          {
            name: "check",
            type: "(tag) => string | { error }",
            optional: true,
            children: "Tidies a tag, or says what's wrong with it.",
          },
          { name: "max", type: "number", default: "no limit", children: "The most tags it takes." },
          {
            name: "separators",
            type: "readonly string[]",
            default: '[",", "Enter"]',
            children: "What ends a tag: single characters, and names of keys. Tab does too, when there's text.",
          },
          {
            name: "duplicates",
            type: "boolean",
            default: "false",
            children: "Takes the same tag twice. Without it, capitals make no difference.",
          },
          { name: "suggestions", type: "readonly string[]", optional: true, children: "Tags to offer while typing." },
          { name: "name", type: "string", optional: true, children: "In a form: each tag is sent under it." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          {
            name: "labels",
            type: "Partial<TagFieldLabels>",
            optional: true,
            children: (
              <>
                What it says when something is wrong: <C>full(max)</C>, <C>required</C>. What a screen reader hears:{" "}
                <C>tags(label)</C>, <C>remove(tag)</C>, <C>added(tags)</C>, <C>removed(tags)</C>, <C>marked(tag)</C>,{" "}
                <C>twice(tag)</C>, <C>walk</C>, <C>change</C>, <C>results(count)</C>.
              </>
            ),
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the real <C>input</C>; <C>className</C> and <C>style</C> go to the root.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-tag-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-tag-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, crosses and hint." },
          { name: "--anwyn-tag-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What it lies in." },
          { name: "--anwyn-tag-fill", light: "#262421 at 10%", dark: "#eae7df at 14%", children: "The tags." },
          { name: "--anwyn-tag-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairline." },
          { name: "--anwyn-tag-paper", light: "#fbfaf6", dark: "#262421", children: "The list." },
          { name: "--anwyn-tag-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-tag-radius", light: "0.875em", dark: "0.875em", children: "Field and list." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The line is an ordinary text field, and the tags are a named list beside it. Tab stops at the line only. At the
        start of the text the arrow keys go to the tags; there Home goes to the first and End back to the line, Enter or{" "}
        <C>F2</C> changes a tag, and Delete or Backspace removes it. In an empty line Backspace marks the tag before it,
        says so, and removes it the second time; held down, it stops there. In a right-to-left page the arrows are the
        other way round.
      </p>
      <p className={p}>
        What was added, removed or there already is spoken politely, and so is the reason a tag is turned away. With
        suggestions the line is a combobox: the arrows open the list and go through it, Enter chooses, Escape closes.
        Enter without a row chosen takes what you typed.
      </p>
      <p className={p}>
        A word that&apos;s still being composed, as in Japanese, is left alone until it&apos;s finished. On a touch
        screen the tags are taller, and removing one doesn&apos;t bring the keyboard up.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        Nothing glides or fades. A tag that&apos;s there already dims for a moment instead of nodding.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Leaving the field makes a tag of what&apos;s still being typed, so nothing is forgotten when the form is sent.
        If <C>check</C> turned it away, the field is invalid, and the form isn&apos;t sent until it&apos;s put right or
        taken out.
      </p>
    </DocPage>
  );
}
