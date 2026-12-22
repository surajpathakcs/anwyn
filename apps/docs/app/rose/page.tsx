import type { Metadata } from "next";
import { Rose } from "anwyn/rose";

import { Blueprint, C, Code, DocHeader, DocPage, Table, h2, h3, p } from "../_site/doc";

export const metadata: Metadata = {
  title: "Rose",
  description: "A rose drawn from one equation, in small squares. Drag to turn it, click to let it wither.",
};

export default function RosePage() {
  return (
    <DocPage>
      <DocHeader name="Rose">A rose drawn from one equation, as a grid of small squares. Move your pointer near it, drag it to turn it, or
        click it and watch it wither.</DocHeader>

      <Rose className="mx-auto mt-10 w-full max-w-[22rem]" />

      <Blueprint slug="rose">The petals are one parametric surface, lit and sorted into a grid; each square is one cell.</Blueprint>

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
import { Blueprint, C, Code, DocHeader, DocPage, Table, h2, h3, p } from "../_site/doc";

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
    </DocPage>
  );
}
