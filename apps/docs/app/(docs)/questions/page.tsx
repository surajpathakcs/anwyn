import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { QuestionsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "questions") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Questions">
        One question at a time. Press an answer, or type its number and Enter. Backspace goes back, and nothing you
        chose is lost.
      </DocHeader>

      <QuestionsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        For when an assistant needs to know a few things before it starts. The card glides to the height of the next
        question. At the end every answer is on a line of its own: press one to change it, and you come straight back.
      </p>

      <Blueprint slug="questions">The card glides from one height to the next.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="questions" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Questions } from "anwyn/questions";
import "anwyn/questions.css";

<Questions
  aria-label="Before we book"
  items={[
    { id: "room", title: "Which room?", options: [{ value: "byre", label: "The Byre" }] },
    { id: "extras", title: "Anything else?", multiple: true, other: true, optional: true, options },
  ]}
  onDone={(answers) => send(answers)} // { room: ["byre"], extras: ["soup", "A late key"] }
/>`}</Code>
      <p className={p}>
        If <C>onDone</C> returns a promise, it says <C>Sent</C> once that has settled. If it rejects, everything stays,
        to be sent again. A single question is sent at once, without a summary. To ask anew, give it another <C>key</C>.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "Question[]", children: "The questions, in order. More may come." },
          {
            name: "onDone",
            type: "(answers: Record<string, string[]>) => void | Promise<unknown>",
            children: "Called with the values chosen, by question. Own words come last.",
          },
          {
            name: "onSkip",
            type: "() => void",
            optional: true,
            children: "Adds a button that leaves all the questions. Take the card away yourself.",
          },
          { name: "labels", type: "QuestionsLabels", optional: true, children: "The words it says itself." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>Question</h2>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Its name in the answers." },
          { name: "title", type: "string", children: "The question." },
          { name: "text", type: "ReactNode", optional: true, children: "A line under it." },
          { name: "options", type: "{ value, label, text? }[]", children: "What there is to choose." },
          { name: "multiple", type: "boolean", default: "false", children: "Takes more than one." },
          { name: "other", type: "boolean", default: "false", children: "Also takes the reader's own words." },
          { name: "optional", type: "boolean", default: "false", children: "May be left without an answer." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-questions-color", light: "#262421", dark: "#eae7df", children: "Words and the button." },
          { name: "--anwyn-questions-quiet", light: "#6a665e", dark: "#a19d94", children: "Lines under a title." },
          { name: "--anwyn-questions-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the button." },
          { name: "--anwyn-questions-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "A row chosen." },
          {
            name: "--anwyn-questions-edge",
            light: "#262421 at 16%",
            dark: "#eae7df at 20%",
            children: "The card's edge.",
          },
          { name: "--anwyn-questions-accent", light: "#587050", dark: "#9fb993", children: "The number chosen." },
          { name: "--anwyn-questions-error", light: "#a8452f", dark: "#e08a72", children: "When sending failed." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Real radios and checkboxes, so arrows and Space work as everywhere. The number keys work while the focus is in
        the card, except where you are writing. The focus comes along from question to question, and each is read out
        with its place. It never takes the focus by itself.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The next question is simply there.</p>
    </DocPage>
  );
}
