import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { EditorDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "editor") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Rich text editor">
        Write, and look at what comes out beneath. Then copy the page from Word and paste it in: its words and their
        meaning stay, and its fonts, colours and margins don&apos;t.
      </DocHeader>

      <EditorDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It gives out the least HTML there can be: <C>p h2 h3 strong em u s code pre a ul ol li blockquote br</C>, with
        an <C>href</C> on a link and nothing else on anything. The same text is always the same HTML, whichever browser
        it was written in.
      </p>
      <p className={p}>
        What you paste, drop or give it goes through the same sieve. It knows how Word and Google Docs write their lists
        and headings. A script, a style, a handler or a <C>javascript:</C> address never gets through.
      </p>
      <p className={p}>
        Lists, Enter and Backspace work as in Google Docs. Backspace at the start of an item takes its bullet first, and
        joins it to the line before the second time. Enter on an empty item leaves the list.
      </p>
      <p className={p}>
        Markdown works as you type. If you meant the signs themselves, Control Z gives them back, and nothing else.
      </p>

      <Blueprint slug="editor">
        The page is drawn from a text of its own. The browser never edits it alone, and whatever it does is read back.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="editor" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Editor } from "anwyn/editor";
import "anwyn/editor.css";

<Editor label="Letter to our guests" name="letter" placeholder="Dear guest" />`}</Code>
      <p className={p}>
        In a form its HTML is sent under its <C>name</C>. Or keep it yourself; it&apos;s <C>&quot;&quot;</C> when
        there&apos;s nothing to read in it.
      </p>
      <Code>{`<Editor label="Letter to our guests" value={letter} onValueChange={setLetter} />`}</Code>
      <p className={p}>
        You may set it a little later, or change it: what was typed meanwhile stays, and the caret stays with its words.
        A change of your own can be undone like any other. If you don&apos;t take a change, the text goes back to what
        you hold, within a second.
      </p>
      <p className={p}>
        For a short note, allow less. What isn&apos;t allowed has no tool and no key, and becomes plain text when
        it&apos;s pasted.
      </p>
      <Code>{`<Editor
  label="Note to the kitchen"
  allow={["bold", "italic", "link", "bullets"]}
  tools="bubble"
  maxLength={500}
/>`}</Code>
      <p className={p}>
        The HTML is clean when it leaves the browser, but anyone can send your server something else. Check it there as
        well before you show it to others.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          { name: "value", type: "string", optional: true, children: "The HTML, if you keep it." },
          { name: "defaultValue", type: "string", default: '""', children: "The HTML to start with." },
          {
            name: "onValueChange",
            type: "(html: string) => void",
            optional: true,
            children: "Called when the text changes.",
          },
          { name: "allow", type: "EditorMark[]", default: "all", children: "What the text may have. See below." },
          { name: "placeholder", type: "string", optional: true, children: "Shown while it's empty." },
          {
            name: "tools",
            type: '"top" | "bubble" | "none"',
            default: '"top"',
            children: "In a row above the text, or over what's selected. On a phone both are above the keyboard.",
          },
          { name: "name", type: "string", optional: true, children: "In a form: the HTML is sent under it." },
          { name: "required", type: "boolean", default: "false", children: "The form can't be sent while it's empty." },
          { name: "disabled", type: "boolean", default: "false", children: "Also by a fieldset around it." },
          {
            name: "readOnly",
            type: "boolean",
            default: "false",
            children: "It can be read and copied, and its links followed. There are no tools.",
          },
          {
            name: "maxLength",
            type: "number",
            optional: true,
            children: "The most letters, as they're read. A paste that's too long is cut short, and the field says so.",
          },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          {
            name: "labels",
            type: "Partial<EditorLabels>",
            optional: true,
            children: (
              <>
                The names of the tools, such as <C>bold</C> and <C>bullets</C>, and the words around a link:{" "}
                <C>address</C>, <C>save</C>, <C>edit</C>, <C>unlink</C>, <C>wrong</C>. <C>required</C> is said when a
                form is sent without it, and <C>full</C> when there was no room for all of a paste.
              </>
            ),
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root <C>div</C>.
      </p>
      <h3 className={h3}>EditorMark</h3>
      <p className={p}>
        <C>bold</C>, <C>italic</C>, <C>underline</C>, <C>strike</C>, <C>code</C> and <C>link</C> are for words.{" "}
        <C>heading</C>, <C>bullets</C>, <C>numbers</C>, <C>quote</C> and <C>codeblock</C> are for lines. A heading comes
        in two sizes, <C>h2</C> and <C>h3</C>; your page has the <C>h1</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-editor-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-editor-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, hint and quotes." },
          { name: "--anwyn-editor-paper", light: "#fbfaf6", dark: "#262421", children: "Beneath it all." },
          { name: "--anwyn-editor-bed", light: "#262421 at 4%", dark: "#eae7df at 5%", children: "The field." },
          {
            name: "--anwyn-editor-fill",
            light: "#262421 at 10%",
            dark: "#eae7df at 15%",
            children: "Code, and a tool that's on.",
          },
          { name: "--anwyn-editor-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairlines." },
          {
            name: "--anwyn-editor-accent",
            light: "#4a6b52",
            dark: "#a3c2a8",
            children: "Links, and a tool that's on.",
          },
          { name: "--anwyn-editor-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-editor-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
          { name: "--anwyn-editor-min", light: "9em", dark: "9em", children: "The least height of the text." },
          { name: "--anwyn-editor-max", light: "none", dark: "none", children: "The most. After that it scrolls." },
          {
            name: "--anwyn-editor-top",
            light: "0px",
            dark: "0px",
            children: "Where the tools stop as the page scrolls. Set it to the height of a fixed header.",
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The text is one text box of many lines, with its label. The tools are one toolbar and one stop for Tab: Alt F10
        goes to it from the text, the arrows walk along it, and Escape goes back. Each says whether it&apos;s on where
        the caret is.
      </p>
      <p className={p}>
        Control B, I and U are for marks, Control Shift X strikes through, Control Shift 7 and 8 make lists, and Control
        K a link; on a Mac it&apos;s Command. Tab puts a list item in, and Shift Tab takes it out. Anywhere else Tab
        leaves the field, and so does Shift Tab from an item that&apos;s all the way out.
      </p>
      <p className={p}>
        With the caret in a link, Tab goes on to where it leads, and to its two buttons. While a word is being composed,
        as in Japanese, the browser writes and all keys are its own.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The outline and the small panels are there at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Pictures and tables aren&apos;t part of it. A pasted picture is left out, and each row of a table becomes a
        line. An address is made a link by Control K or by pasting it, and not by typing it.
      </p>
    </DocPage>
  );
}
