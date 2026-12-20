import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ReadingLine } from "anwyn/reading-line";
import "anwyn/reading-line.css";

export const metadata: Metadata = {
  title: "Reading line",
  description: "Where you are in a long read: a glowing pixel rides a line past each section.",
};

function Code({ children }: { children: string }) {
  return (
    <pre className="my-6 overflow-x-auto rounded-lg bg-code px-5 py-4 font-mono text-[13px] leading-6">
      <code>{children.trim()}</code>
    </pre>
  );
}

function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-rule">
            {head.map((h) => (
              <th key={h} className="py-2 pr-6 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-rule align-top">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-6 leading-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const h2 = "mt-20 text-2xl font-medium tracking-tight scroll-mt-24";
const h3 = "mt-10 text-lg font-medium tracking-tight scroll-mt-24";
const p = "mt-4 leading-7 text-foreground/85";

export default function ReadingLinePage() {
  return (
    <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-[60vh] pt-16">
      <ReadingLine target="main article" />
      <article>
        <p className="text-sm uppercase tracking-widest text-muted">Component</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tight">Reading line</h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
          Where you are in a long read. A glowing pixel rides a line down the article&apos;s sections, lighting each
          one as it passes. It&apos;s running on this page: scroll, and watch the left edge.
        </p>

        <h2 className={h2}>What it does</h2>
        <p className={p}>
          On wide screens, a line runs down the left of the article with its sections beside it. As you read, a pixel
          travels the line, a little further for every paragraph that scrolls past. When it reaches a section&apos;s
          mark, the mark lights and throws off a few sparks. The section you&apos;re in opens to show its subsections.
          Below the list, a meter fills and the minutes left count down.
        </p>
        <p className={p}>
          On narrow screens, and for articles without headings, it becomes a slim bar across the top of the window
          instead, with a bead of light at its tip.
        </p>

        <h3 className={h3}>Sections and subsections</h3>
        <p className={p}>
          Every <C>h2</C> in the article is a section, and every <C>h3</C> a subsection of the section before it.
          Headings without an <C>id</C> are given one from their text, so each entry in the list is a link you can
          share.
        </p>

        <h3 className={h3}>The reading line</h3>
        <p className={p}>
          A section counts as being read once its heading has scrolled above an imaginary line near the top of the
          window, 100px down by default. Clicking an entry scrolls its heading to just past that line, so the section
          you jumped to is the one that lights up.
        </p>

        <h2 className={h2}>Install</h2>
        <Code>npm i anwyn</Code>
        <p className={p}>
          Anwyn needs React 19 or later. Import the styles once, anywhere: in your root layout, or next to the
          component.
        </p>

        <h2 className={h2}>Usage</h2>
        <Code>{`
import { ReadingLine } from "anwyn/reading-line";
import "anwyn/reading-line.css";

export default function Post() {
  return (
    <main>
      <ReadingLine />
      <article>{/* your post, with h2s and h3s */}</article>
    </main>
  );
}
`}</Code>
        <p className={p}>
          It follows the first <C>article</C> on the page. To follow another element, pass a selector or a ref as{" "}
          <C>target</C>.
        </p>

        <h3 className={h3}>In Next.js</h3>
        <p className={p}>
          The component is marked <C>&quot;use client&quot;</C>, so you can render it straight from a server component
          such as a page or a layout. It finds the article after the page loads, so the article itself can stay a
          server component.
        </p>

        <h2 className={h2}>Props</h2>
        <Table
          head={["Prop", "Default", "What it does"]}
          rows={[
            [<C key="t">target</C>, <C key="d">&quot;article&quot;</C>, "The article to follow: a CSS selector or a ref."],
            [<C key="t">offset</C>, <C key="d">100</C>, "Where the reading line sits, in px from the top of the window."],
            [<C key="t">wordsPerMinute</C>, <C key="d">238</C>, "Reading speed, for the minutes left."],
            [
              <C key="t">palette</C>,
              <C key="d">ROSE</C>,
              "The colours of the pixel, the trail and the meter, from shadow to highlight. One meter square per colour.",
            ],
            [<C key="t">label</C>, <C key="d">&quot;Contents&quot;</C>, "The accessible name of the contents list."],
            [<C key="t">className</C>, "", "Added to the rail."],
          ]}
        />

        <h2 className={h2}>Styling</h2>
        <p className={p}>
          Its greys are mixed from your page&apos;s own text colour, so it suits light and dark pages without any
          setup. To restyle it, set any of these variables on <C>.anwyn-rl</C>.
        </p>
        <Table
          head={["Variable", "Default", "What it sets"]}
          rows={[
            [<C key="v">--anwyn-rl-column</C>, <C key="d">52rem</C>, "The width of your article's column. The rail sits just left of it."],
            [<C key="v">--anwyn-rl-top</C>, <C key="d">8rem</C>, "How far down the window the rail starts."],
            [<C key="v">--anwyn-rl-bg</C>, <C key="d">Canvas</C>, "The inside of an unread mark. Set it to your page's background."],
            [<C key="v">--anwyn-rl-font</C>, "system monospace", "The font of the meter and the minutes left."],
            [<C key="v">--anwyn-rl-unread</C>, "38% of text", "Sections not yet read."],
            [<C key="v">--anwyn-rl-read</C>, "55% of text", "Sections already read."],
            [<C key="v">--anwyn-rl-active</C>, "text", "The section being read, and lit marks."],
          ]}
        />

        <h3 className={h3}>Colours</h3>
        <p className={p}>
          The default palette is the rose&apos;s: twelve colours from indigo shadow to peach highlight. Pass your own to{" "}
          <C>palette</C>, and the pixel, its trail, the sparks and the meter all follow it.
        </p>
        <Code>{`<ReadingLine palette={["#0f766e", "#14b8a6", "#5eead4", "#ccfbf1"]} />`}</Code>

        <h3 className={h3}>Smooth scrolling libraries</h3>
        <p className={p}>
          If your site scrolls with Lenis, the rail&apos;s own list still scrolls on its own when it&apos;s taller than
          the window: it carries <C>data-lenis-prevent</C>.
        </p>

        <h2 className={h2}>Accessibility</h2>
        <p className={p}>
          The rail is a <C>nav</C> labelled &quot;Contents&quot;, and the section being read is marked with{" "}
          <C>aria-current=&quot;location&quot;</C>. Subsections of closed sections are inert, so keyboard users only
          tab through what they can see. The pixel, the meter and the bar are decoration, hidden from screen readers.
        </p>

        <h3 className={h3}>Reduced motion</h3>
        <p className={p}>
          With reduced motion on, nothing animates in, the sparks stay still, and clicking a section jumps straight to
          it instead of scrolling.
        </p>
      </article>
    </main>
  );
}
