import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { HouseDemo, ShortDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "terminal") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Terminal">
        A command that types itself, on paper by day and on slate by night. Press it to see the rest at once, and copy
        only what is to be typed.
      </DocHeader>

      <HouseDemo />

      <Blueprint slug="terminal">
        A hand is quick inside a word, and takes a breath before the next. A machine prints a line at once.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Use it to show how little it takes to start. It begins when it&apos;s seen, waits when it&apos;s out of view,
        and can be played again. It&apos;s as tall from the start as it will be at its end, so nothing under it moves.
      </p>
      <p className={p}>
        The same words are always typed by the same hand: the pauses come from the text. A long command goes quicker,
        and none takes more than two and a half seconds.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="terminal" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Terminal } from "anwyn/terminal";
import "anwyn/terminal.css";

<Terminal
  title="~/guest-house"
  steps={[
    { run: "npm create guest-house" },
    { ask: "How many rooms?", answer: "4" },
    { out: <><mark>✓</mark> Open at <b>localhost:3000</b></>, after: 1300 },
  ]}
/>`}</Code>

      <h3 className={h3}>One line</h3>
      <ShortDemo />
      <Code>{`<Terminal steps={[{ run: "npm i anwyn" }]} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "steps",
            type: "TerminalStep[]",
            children: (
              <>
                In order: <C>{"{ run }"}</C> is typed, <C>{"{ out, after }"}</C> is printed, <C>{"{ ask, answer }"}</C>{" "}
                asks and types the answer. <C>after</C> is in ms, 320 if you leave it out.
              </>
            ),
          },
          { name: "title", type: "string", optional: true, children: <>A few words above it.</> },
          {
            name: "when",
            type: '"view" | "mount"',
            default: '"view"',
            children: <>Begins when it&apos;s seen, or at once.</>,
          },
          {
            name: "prompt",
            type: "string",
            default: '"$"',
            children: <>Before each command. Never copied or read out.</>,
          },
          {
            name: "copy",
            type: "boolean",
            default: "true",
            children: <>Has a button that copies the commands, if there are any.</>,
          },
          {
            name: "labels",
            type: "Partial<TerminalLabels>",
            default: "English",
            children: <>What it says: terminal, copy, copied, refused, skip, again.</>,
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: <>Paper, or slate.</>,
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        In what it prints, <C>b</C> is in the ink and <C>mark</C> in the accent.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-terminal-ground", light: "#f8f4ea", dark: "#2b3032", children: <>Paper, and slate.</> },
          { name: "--anwyn-terminal-colour", light: "#2b2822", dark: "#ecebe4", children: <>What is typed.</> },
          { name: "--anwyn-terminal-quiet", light: "#6b6557", dark: "#a9b0ae", children: <>What is printed.</> },
          {
            name: "--anwyn-terminal-accent",
            light: "#5a6d31",
            dark: "#bccb95",
            children: <>The prompt, the cursor and a mark.</>,
          },
          { name: "--anwyn-terminal-font", light: "the system's mono", children: <>Its typeface.</> },
          { name: "--anwyn-terminal-radius", light: "0.75rem", children: <>Its corners.</> },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        All its text is in the page from the start, for search and for screen readers, which never hear it letter by
        letter. Tab to a link in what isn&apos;t printed yet, and the rest is shown at once. Skip, play again and copy
        are buttons. With reduced motion, or without scripts, it&apos;s simply all there.
      </p>
    </DocPage>
  );
}
