import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { MarkdownDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "markdown") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Markdown">
        An AI&apos;s answer as it should look, also while it&apos;s still arriving. Ask for the query below and watch
        the code and the table come in.
      </DocHeader>

      <Views slug="markdown">
        <MarkdownDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A model sends its answer in pieces, cut anywhere: half a word, one star of two, a table with no rows yet. This
        reads each half as what it will become, so nobody sees <C>**</C> or a row of dashes. Words are let out at a
        steady pace, and what is already there is never drawn again.
      </p>

      <Blueprint slug="markdown">What&apos;s half written is shown as if it were whole.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="markdown" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Markdown } from "anwyn/markdown";
import "anwyn/markdown.css";

<Markdown text={answer} streaming={isStreaming} />`}</Code>
      <p className={p}>
        <C>text</C> is all there is so far, not only the newest piece. It doesn&apos;t matter which model or SDK it
        comes from.
      </p>

      <h3 className={h3}>From your own route</h3>
      <Code>{`const [answer, setAnswer] = useState("");
const [isStreaming, setIsStreaming] = useState(false);

async function ask(question: string) {
  setAnswer("");
  setIsStreaming(true);
  try {
    const response = await fetch("/api/ask", { method: "POST", body: question });
    if (!response.ok || !response.body) throw new Error("No answer");
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      const { value } = part;
      setAnswer((text) => text + value);
    }
  } finally {
    setIsStreaming(false);
  }
}`}</Code>

      <h3 className={h3}>In a conversation</h3>
      <p className={p}>
        <C>Chat</C> takes anything as a message, so give it one of these. It follows the end as the answer grows, and
        reads it out once it&apos;s whole.
      </p>
      <Code>{`<Chat
  label="Assistant"
  messages={messages.map(({ id, from, text, status }) => ({
    id,
    from,
    status,
    content: from === "me" ? text : <Markdown text={text} streaming={status === "streaming"} />,
  }))}
/>`}</Code>

      <h3 className={h3}>Diagrams, citations and your own links</h3>
      <Code>{`// Outside your component, so that they stay the same.
const renderCode = ({ lang, code, done }) =>
  lang === "mermaid" && done ? <Diagram source={code} /> : undefined;
const renderLink = ({ href, children }) =>
  href.startsWith("/") ? <Link href={href}>{children}</Link> : undefined;

<Markdown text={answer} renderCode={renderCode} renderLink={renderLink} />`}</Code>

      <h2 className={h2}>What it won&apos;t do</h2>
      <p className={p}>
        An answer can be steered by whatever the model has read, so nothing in it is trusted. HTML is shown as text and
        never run. A link may only lead to <C>http</C>, <C>https</C>, <C>mailto</C>, <C>tel</C> or your own site.
        Pictures aren&apos;t loaded until you allow them with <C>images</C>, because an address like <C>?said=…</C> can
        send a conversation to a stranger. They show as links instead.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "text", type: "string", children: "The Markdown, as much as there is so far." },
          { name: "streaming", type: "boolean", default: "false", children: "More of it is coming." },
          { name: "topHeading", type: "number", default: "3", children: "The level a # gets on your page." },
          {
            name: "images",
            type: "boolean | (src) => boolean",
            default: "false",
            children: "Which pictures may load.",
          },
          {
            name: "renderCode",
            type: "({ code, lang, done }) => ReactNode",
            optional: true,
            children: "Your own block of code. Return undefined to leave it to us.",
          },
          {
            name: "renderLink",
            type: "({ href, title, children }) => ReactNode",
            optional: true,
            children: "Your own link. Return undefined to leave it to us.",
          },
          { name: "labels", type: "MarkdownLabels", optional: true, children: "The words it says itself." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>What it reads</h2>
      <p className={p}>
        CommonMark, with GitHub&apos;s tables, lists of things to do, struck out words and bare addresses. It colours
        TypeScript, JavaScript, CSS, HTML, JSON, shell, diffs, Python, SQL, YAML, Go, Rust, Java and C. Footnotes and
        mathematics are left as they were written.
      </p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>It takes the size of the text around it, and has no space of its own on the outside.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-markdown-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-markdown-quiet", light: "#6a665e", dark: "#a19d94", children: "Quotes and comments." },
          { name: "--anwyn-markdown-line", light: "#262421 at 14%", dark: "#eae7df at 16%", children: "Lines." },
          { name: "--anwyn-markdown-bed", light: "#262421 at 5.5%", dark: "#eae7df at 8%", children: "Behind code." },
          { name: "--anwyn-markdown-string", light: "#55682f", dark: "#b3c48b", children: "Strings and numbers." },
          { name: "--anwyn-markdown-gap", light: "1em", dark: "1em", children: "Between paragraphs." },
          { name: "--anwyn-markdown-font", light: "ui-monospace", dark: "ui-monospace", children: "The code's type." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s marked as busy until it&apos;s whole. Headings start at the level you give, so an answer doesn&apos;t
        upset the outline of your page. A table or code that is wider than the screen scrolls by itself, and can be
        reached and scrolled by keyboard.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Words are shown as they arrive, whole, without fading.</p>
    </DocPage>
  );
}
