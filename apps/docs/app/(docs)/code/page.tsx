import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { DiffDemo, FocusDemo, FoldDemo, InstallDemo, StepsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "code") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Code">
        Code that shows what changed. Go from step to step: the lines that stayed glide to their new places, and the new
        ones arrive in the gaps.
      </DocHeader>

      <StepsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Give it other code and it works out which lines are the same ones, even if they moved in or out. Those travel;
        the rest fade. Change it again halfway and every line carries on from where it is. When too little is left of
        the old code to follow, it fades across instead.
      </p>
      <p className={p}>
        The colours are quiet: weight for keywords, grey for comments, and one accent for strings. The highlighting is
        its own and small enough to send to a browser, and it runs on the server too, so the first paint is coloured.
      </p>

      <Blueprint slug="code">Two lines go in, and the ones below make room.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="code" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Code } from "anwyn/code";
import "anwyn/code.css";

<Code name="send.jsx" code={steps[step]} />`}</Code>

      <h3 className={h3}>Several files</h3>
      <InstallDemo />
      <Code>{`<Code
  files={[
    { name: "npm", code: "npm i anwyn", lang: "bash" },
    { name: "pnpm", code: "pnpm add anwyn", lang: "bash" },
  ]}
/>`}</Code>

      <h3 className={h3}>Lines to look at</h3>
      <p className={p}>
        The others step back, and return when you point at the code or go into it with the keyboard, so nothing is ever
        hard to read.
      </p>
      <FocusDemo />
      <Code>{`<Code name="send.jsx" code={code} focus="4, 6-10" numbers />`}</Code>

      <h3 className={h3}>What changed</h3>
      <DiffDemo />
      <Code>{`<Code lang="diff" code={change} />`}</Code>

      <h3 className={h3}>Long files</h3>
      <FoldDemo />
      <Code>{`<Code name="send.jsx" code={code} lines={8} />`}</Code>

      <h3 className={h3}>Other languages</h3>
      <p className={p}>
        It knows TypeScript, JavaScript, JSX, CSS, HTML, JSON, shell, diffs, Python, SQL, YAML, Go, Rust, Java and C.
        For any other, pass <C>tokens</C>: the lines, each as a list of <C>{"{ text, kind }"}</C>, from Shiki or from
        your server.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "code",
            type: "string",
            optional: true,
            children: <>The text. Blank lines at its start and end are dropped.</>,
          },
          {
            name: "lang",
            type: "CodeLang",
            default: "from name",
            children: <>tsx, ts, jsx, js, css, html, json, bash, diff, python, sql, yaml, go, rust, java, c or text.</>,
          },
          { name: "name", type: "string", optional: true, children: <>A file name above the code.</> },
          {
            name: "files",
            type: "CodeFile[]",
            optional: true,
            children: <>Several files as tabs, instead of code, lang, name and tokens.</>,
          },
          {
            name: "file",
            type: "string",
            optional: true,
            children: <>The open file&apos;s name, if you keep track of it yourself.</>,
          },
          { name: "defaultFile", type: "string", default: "the first", children: <>The file to start with.</> },
          {
            name: "onFileChange",
            type: "(name) => void",
            optional: true,
            children: <>Called with a file&apos;s name when it&apos;s opened.</>,
          },
          {
            name: "focus",
            type: "string",
            optional: true,
            children: <>The lines to look at, such as &quot;2, 5-8&quot;. The others go quiet.</>,
          },
          {
            name: "numbers",
            type: "boolean",
            default: "false",
            children: <>Shows line numbers. They&apos;re never copied or read out.</>,
          },
          {
            name: "lines",
            type: "number",
            optional: true,
            children: <>Folds the code after this many lines, with a button for the rest.</>,
          },
          {
            name: "wrap",
            type: "boolean",
            default: "false",
            children: <>Wraps long lines instead of scrolling sideways.</>,
          },
          {
            name: "tokens",
            type: "CodeToken[][]",
            optional: true,
            children: <>Your own highlighting: the lines, each as its tokens.</>,
          },
          {
            name: "labels",
            type: "Partial<CodeLabels>",
            default: "English",
            children: <>What its buttons say: copy, copied, refused, more, less, code.</>,
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: <>Which palette it uses.</>,
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>Every kind of token has a colour of its own to set, so a brand can have its rainbow.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-code-ground", light: "transparent", children: <>Behind the code.</> },
          { name: "--anwyn-code-colour", light: "#262421", dark: "#eae7df", children: <>Its ink.</> },
          {
            name: "--anwyn-code-quiet",
            light: "#6a665e",
            dark: "#a19d94",
            children: <>Comments, punctuation, names and numbers of lines.</>,
          },
          {
            name: "--anwyn-code-string",
            light: "#55682f",
            dark: "#b3c48b",
            children: <>The accent: strings, numbers and added lines.</>,
          },
          { name: "--anwyn-code-removed", light: "#9a4a36", dark: "#e0a08c", children: <>Removed lines in a diff.</> },
          {
            name: "--anwyn-code-keyword",
            light: "the ink",
            children: <>Also -comment, -punctuation, -number, -function, -tag and -property.</>,
          },
          { name: "--anwyn-code-font", light: "the system's mono", children: <>Its typeface.</> },
          { name: "--anwyn-code-radius", light: "0.875rem", children: <>Its corners.</> },
          { name: "--anwyn-code-tab", light: "2", children: <>How wide a tab is, in characters.</> },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s real text, selected and copied exactly as you gave it. Files are tabs, with the arrow keys. A block
        takes the keyboard&apos;s focus only while it scrolls. Lines on their way out are hidden from screen readers,
        and with reduced motion every change is there at once.
      </p>
    </DocPage>
  );
}
