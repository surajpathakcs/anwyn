import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TraceDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "trace") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Trace">
        What an assistant is doing, in one calm line. Press it for the whole story, before or after it&apos;s done. When
        it needs your word it opens by itself.
      </DocHeader>

      <TraceDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The line rolls from step to step and its height never changes, so what you&apos;re reading stays where it is.
        Quick steps are each kept long enough to read. At the end it sums up: how many steps, and how long.
      </p>

      <Blueprint slug="trace">One line high, whatever goes on in it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="trace" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Trace } from "anwyn/trace";
import "anwyn/trace.css";

<Trace
  busy={answering}
  steps={[
    { id: "1", title: "Reading the ferry times", state: "done", from, to, output: "Uig, 21:40" },
    { id: "2", title: "Book the Byre", state: "asking", input: { nights: 2 } },
  ]}
  onDecide={(id, allow) => answer(id, allow)}
/>`}</Code>
      <p className={p}>
        Put it in a <C>Chat</C> message, above the answer. Give it new steps as they come, and leave <C>busy</C> on
        until there will be no more: between two steps it then stays with the last one.
      </p>

      <h2 className={h2}>Asking first</h2>
      <p className={p}>
        A step that is <C>asking</C> opens the story and shows two buttons. It never takes the focus, so nobody allows
        anything by typing. If <C>onDecide</C> returns a promise, it says <C>Allowed</C> once that has settled. If it
        rejects, the buttons come back and it says so. If it says nothing for some seconds, the buttons work again.
        Without
        <C>onDecide</C> there are no buttons, and a step whose title or input changes is asked about anew.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "steps", type: "TraceStep[]", children: "The steps so far, oldest first." },
          { name: "busy", type: "boolean", default: "false", children: "More steps may still come." },
          {
            name: "onDecide",
            type: "(id: string, allow: boolean) => void | Promise<unknown>",
            optional: true,
            children: "The answer to a step that asks.",
          },
          { name: "open", type: "boolean", optional: true, children: "Whether it's open, if you keep it yourself." },
          { name: "defaultOpen", type: "boolean", default: "false", children: "Whether it starts open." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            optional: true,
            children: "When it opens or closes.",
          },
          { name: "label", type: "string", default: '"Steps"', children: "Its name for screen readers." },
          { name: "labels", type: "TraceLabels", optional: true, children: "The words it says itself." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>TraceStep</h2>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Stays the same while the step goes on." },
          { name: "title", type: "ReactNode", children: "What it does, in a few words." },
          {
            name: "state",
            type: '"waiting" | "running" | "done" | "failed" | "asking"',
            children: "Where it has got to.",
          },
          { name: "text", type: "ReactNode", optional: true, children: "More about it. It may still be growing." },
          {
            name: "input",
            type: "unknown",
            optional: true,
            children: "What it was given: data, or JSON as text. Shown folded, as names and values.",
          },
          { name: "output", type: "ReactNode", optional: true, children: "What came of it." },
          { name: "from", type: "Date", optional: true, children: "When it began. Without it there's no time." },
          { name: "to", type: "Date", optional: true, children: "When it ended." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-trace-colour", light: "#262421", dark: "#eae7df", children: "Words, and the Allow button." },
          { name: "--anwyn-trace-quiet", light: "#6a665e", dark: "#a19d94", children: "The line at rest, and times." },
          { name: "--anwyn-trace-ink", light: "#fbfaf6", dark: "#1b1a17", children: "The word Allow." },
          { name: "--anwyn-trace-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Under the input." },
          { name: "--anwyn-trace-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The thread." },
          { name: "--anwyn-trace-accent", light: "#587050", dark: "#9fb993", children: "A step that asks." },
          { name: "--anwyn-trace-error", light: "#a8452f", dark: "#e08a72", children: "A step that failed." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The line is a button that says whether it&apos;s open. A question or a failure is read out at once, other steps
        at most every six seconds, and the end always. When a button you&apos;re on goes away, the focus goes to the
        line.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The words change without rolling, and the dot holds still.</p>
    </DocPage>
  );
}
