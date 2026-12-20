import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Rose } from "anwyn/rose";

export const metadata: Metadata = {
  title: "Rose",
  description: "A rose drawn from one equation, in small squares. Drag to turn it, click to let it wither.",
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

const h2 = "mt-20 text-2xl font-medium tracking-tight";
const h3 = "mt-10 text-lg font-medium tracking-tight";
const p = "mt-4 leading-7 text-foreground/85";

export default function RosePage() {
  return (
    <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">
      <p className="text-sm uppercase tracking-widest text-muted">Component</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">Rose</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        A rose drawn from one equation, as a grid of small squares. Move your pointer near it, drag it to turn it, or
        click it and watch it wither.
      </p>

      <Rose className="mx-auto mt-10 w-full max-w-[22rem]" />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The petals come from the well-known parametric rose: a spiral of 3.6 petals per turn, each opening wider the
        further out it sits. Every frame the surface is lit, sorted by depth into the grid and coloured through a
        gradient, and the deepest shadows are left empty.
      </p>
      <p className={p}>
        When it scrolls into view it rises from a bud and blooms, then turns slowly and leans toward the pointer.
        Squares near the pointer blow off like dust and drift back. Drag it to turn it like a 3D model; let go mid-drag
        and it keeps turning for a moment.
      </p>
      <p className={p}>
        Click it and it withers: it dries from the edges in, the petal rims curl, the head hangs, and the petals let go
        one by one, fluttering down and crumbling as they fall. Then a new bud rises and blooms.
      </p>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <p className={p}>
        Anwyn needs React 19 or later. The rose draws to a canvas, so it has no stylesheet to import.
      </p>

      <h2 className={h2}>Usage</h2>
      <Code>{`
import { Rose } from "anwyn/rose";

export default function Hero() {
  return <Rose className="w-full max-w-sm" />;
}
`}</Code>
      <p className={p}>
        It fills the width it&apos;s given, at a 3 : 4 aspect ratio. To give it a fixed height instead, set one and
        pass <C>style={"{{ aspectRatio: \"auto\" }}"}</C>. The stem fades out at the bottom, so it sits well at the
        foot of a section.
      </p>

      <h3 className={h3}>In Next.js</h3>
      <p className={p}>
        The component is marked <C>&quot;use client&quot;</C>, so you can render it straight from a server component.
        It only starts drawing once it&apos;s on screen, and stops when it scrolls away.
      </p>

      <h2 className={h2}>Props</h2>
      <Table
        head={["Prop", "Default", "What it does"]}
        rows={[
          [
            <C key="t">theme</C>,
            <C key="d">&quot;auto&quot;</C>,
            <>
              <C>&quot;light&quot;</C>, <C>&quot;dark&quot;</C> or <C>&quot;auto&quot;</C>. Auto follows the
              visitor&apos;s system setting. If your site has its own light/dark toggle, pass its value here.
            </>,
          ],
          [
            <C key="t">touch</C>,
            <C key="d">&quot;scroll&quot;</C>,
            <>
              What a swipe on the rose does on a touch screen. <C>&quot;scroll&quot;</C>: up and down swipes scroll the
              page, sideways swipes turn the rose. <C>&quot;turn&quot;</C>: every swipe turns the rose, and the page
              doesn&apos;t scroll from it.
            </>,
          ],
          [
            <C key="t">palette</C>,
            "indigo to orange",
            <>
              Its colours from shadow to highlight, as <C>#rrggbb</C>. Used in both themes. At least two.
            </>,
          ],
          [<C key="t">className</C>, "", "Added to the wrapper. Size it here."],
          [<C key="t">style</C>, "", "Merged into the wrapper's style."],
        ]}
      />

      <h3 className={h3}>Touch screens</h3>
      <p className={p}>
        By default a visitor can always scroll past the rose, even with a thumb on it. Use <C>touch=&quot;turn&quot;</C>{" "}
        when the rose is the point of the page and there&apos;s room around it to scroll from.
      </p>

      <h3 className={h3}>Colours</h3>
      <p className={p}>
        The default palette runs from indigo shadows through magenta to orange, with a cream highlight on dark pages,
        since cream would vanish on paper. As it withers it dries to burgundy and rust whatever the palette.
      </p>
      <Code>{`<Rose palette={["#0b3d2e", "#16765a", "#2fb383", "#8ee6b8", "#e8fff3"]} />`}</Code>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The rose is decoration, so it&apos;s hidden from screen readers. Put anything important in the text beside it.
      </p>

      <h3 className={h3}>Reduced motion</h3>
      <p className={p}>
        With reduced motion on, it&apos;s drawn once, fully open and still. It doesn&apos;t turn, lean, blow away or
        wither.
      </p>
    </main>
  );
}
