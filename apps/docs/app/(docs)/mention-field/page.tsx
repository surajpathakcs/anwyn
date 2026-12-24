import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { MentionFieldDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "mention-field") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Mention field">
        Type @ and a few letters: the list opens under the letter you typed. Enter writes the name. Then try to delete
        half of it.
      </DocHeader>

      <MentionFieldDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A name in the text is one thing. Backspace marks all of it, and takes it the second time. Type in the middle of
        it, or put letters straight after it, and it&apos;s plain words again; Control Z, or Command Z, makes it a name
        once more.
      </p>
      <p className={p}>
        The list opens only where a word begins, so an address such as <C>ana@example.com</C> is left in peace. It
        stands above the line when there&apos;s no room below, and goes when its line is scrolled out of sight.
      </p>
      <p className={p}>
        The field is a real <C>textarea</C>. The beds under the names are drawn behind it, from the places of the
        letters.
      </p>

      <Blueprint slug="mention-field">
        The list hangs from the letter that opened it. The bed is drawn behind the text, and takes up no room in it.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="mention-field" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { MentionField } from "anwyn/mention-field";
import "anwyn/mention-field.css";

const people = [
  { id: "hana", name: "Hana Sato", detail: "Room 3" },
  { id: "marek", name: "Marek Nowak", detail: "Room 4" },
];

<MentionField label="Note to the kitchen" name="note" triggers={{ "@": people }} />`}</Code>
      <p className={p}>
        The value is plain text, with each mention written as <C>@[Hana Sato](hana)</C>. That&apos;s also what the form
        sends. When the value changes you&apos;re given the mentions too, in order.
      </p>
      <Code>{`<MentionField
  label="Note to the kitchen"
  triggers={{ "@": people, "#": rooms }}
  value={note}
  onValueChange={(value, mentions) => {
    setNote(value);
    setTold(mentions.map(({ id }) => id));
  }}
/>`}</Code>
      <p className={p}>
        A trigger can have a search instead of a list. While the next answer is on its way the old one stays, and an
        answer to an old question is dropped. If the search fails, the list says so and offers another go.
      </p>
      <Code>{`const search = async (query: string, signal: AbortSignal) => {
  const answer = await fetch(\`/api/people?name=\${encodeURIComponent(query)}\`, { signal });
  if (!answer.ok) throw new Error(answer.statusText);
  return (await answer.json()) as MentionOption[];
};

<MentionField label="Note to the kitchen" triggers={{ "@": search }} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          {
            name: "triggers",
            type: "Record<string, MentionOption[] | (query, signal) => Promise<MentionOption[]>>",
            children: "What opens a list, and what's in it.",
          },
          { name: "value", type: "string", optional: true, children: "The text, if you keep it." },
          { name: "defaultValue", type: "string", default: '""', children: "The text to start with." },
          {
            name: "onValueChange",
            type: "(value: string, mentions: readonly Mention[]) => void",
            optional: true,
            children: (
              <>
                Called when it changes. A <C>Mention</C> has a <C>trigger</C>, an <C>id</C> and a <C>name</C>.
              </>
            ),
          },
          { name: "minRows", type: "number", default: "3", children: "The fewest lines it stands at." },
          { name: "maxRows", type: "number", default: "12", children: "The most it grows to; then it scrolls." },
          { name: "name", type: "string", optional: true, children: "In a form: the value is sent under it." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          {
            name: "labels",
            type: "Partial<MentionFieldLabels>",
            optional: true,
            children: (
              <>
                The words in the list: <C>empty</C>, <C>loading</C>, <C>failed</C>, <C>retry</C>. Beneath the field:{" "}
                <C>full(name)</C>. What a screen reader hears: <C>results(count)</C>, <C>list(label)</C>.
              </>
            ),
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the real <C>textarea</C>; <C>className</C> and <C>style</C> go to the root. Limits such as{" "}
        <C>maxLength</C> count the text as it&apos;s read, not the value. A name that doesn&apos;t fit isn&apos;t put
        in, and the field says so.
      </p>
      <h3 className={h3}>MentionOption</h3>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "What the value holds beside the name. Unique in its list." },
          { name: "name", type: "string", children: "What's written, and what typing finds." },
          { name: "detail", type: "string", optional: true, children: "A quieter word at the end of the row." },
          { name: "picture", type: "ReactNode", optional: true, children: "A small round one before the name." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-mention-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-mention-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, details and hint." },
          { name: "--anwyn-mention-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The field." },
          { name: "--anwyn-mention-fill", light: "#262421 at 12%", dark: "#eae7df at 17%", children: "The names." },
          { name: "--anwyn-mention-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairline." },
          { name: "--anwyn-mention-paper", light: "#fbfaf6", dark: "#262421", children: "The list." },
          { name: "--anwyn-mention-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-mention-radius", light: "0.875em", dark: "0.875em", children: "Field and list." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It stays an ordinary text area. The focus never leaves the text: the arrows go through the list, Enter or Tab
        writes the name, and Escape closes the list and nothing around it. With no list open these keys do what they
        always do.
      </p>
      <p className={p}>
        The number of names is spoken politely once typing stops, and so are an empty list and a failed search. Marking
        a name selects it, which screen readers read out. A word that&apos;s still being composed, as in Japanese, keeps
        its own keys.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The field takes its new height at once, and the list neither fades nor slides.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        A name that&apos;s cut, copied or dragged to a mention field stays a name; anywhere else it&apos;s the plain
        words. If somebody types <C>@[</C> by hand, the value has a backslash in it, and it isn&apos;t taken for a
        mention.
      </p>
      <p className={p}>
        The mentions in a value are found by its triggers, so have those there from the first render. Their lists may
        come later.
      </p>
    </DocPage>
  );
}
