import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { GuestsDemo, TidesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "scroll-area") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Scroll area">
        The browser&apos;s own scrolling, with a thin bar that is there when you want it, and edges that show
        there&apos;s more. Scroll back in the log, and it stops following.
      </DocHeader>

      <GuestsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The browser does the scrolling, so the wheel, keys, touch and find in page work as they do anywhere else. The
        bar is drawn over the content and takes no room. It comes while you scroll or have the mouse over the area,
        grows when you reach for it, and can be dragged. Press beside it and it comes to you.
      </p>
      <p className={p}>
        An edge fades only while there is more beyond it. When the content or the area changes size, the bar and the
        edges follow.
      </p>

      <Blueprint slug="scroll-area">What is seen, out of all there is.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="scroll-area" />

      <h2 className={h2}>Usage</h2>
      <p className={p}>Give it a height, or only a limit. Without either there is nothing to scroll.</p>
      <Code>{`import { ScrollArea } from "anwyn/scroll-area";
import "anwyn/scroll-area.css";

<ScrollArea label="Guests" style={{ maxHeight: 320 }}>
  <GuestList />
</ScrollArea>`}</Code>

      <h3 className={h3}>A log that keeps arriving</h3>
      <p className={p}>
        <C>stickToEnd</C> starts at the end and stays there as more arrives. Scroll back to read, and it leaves you in
        peace until you return to the end.
      </p>
      <Code>{`<ScrollArea label="House log" stickToEnd style={{ height: 240 }}>
  {lines}
</ScrollArea>`}</Code>

      <h3 className={h3}>Sideways</h3>
      <Code>{`<ScrollArea axis="x" label="Tides this week">
  <ul className="flex gap-3">{days}</ul>
</ScrollArea>`}</Code>
      <TidesDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "label",
            type: "string",
            optional: true,
            children:
              "What is in it, for screen readers. It's a region of the page while there is something to scroll.",
          },
          { name: "axis", type: '"x" | "y" | "both"', default: '"y"', children: "Which way it scrolls." },
          {
            name: "bars",
            type: '"auto" | "always" | "hidden"',
            default: '"auto"',
            children: "When the bar is there. auto is while it scrolls, or with the mouse over the area.",
          },
          { name: "fade", type: "boolean", default: "true", children: "Fades the edges where there is more." },
          {
            name: "stickToEnd",
            type: "boolean",
            default: "false",
            children: "Stays at the end as more arrives, unless you've scrolled back.",
          },
          {
            name: "viewportRef",
            type: "Ref<HTMLDivElement>",
            optional: true,
            children: "The element that scrolls, for scrollTo and the like.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root element, except <C>onScroll</C>, which goes to the element that scrolls. Padding
        belongs on what you put inside.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-scroll-bar", light: "#262421 at 50%", dark: "#eae7df at 45%", children: "The bar." },
          {
            name: "--anwyn-scroll-bar-held",
            light: "#262421 at 75%",
            dark: "#eae7df at 75%",
            children: "The bar under the mouse, or held.",
          },
          { name: "--anwyn-scroll-fade", light: "2rem", dark: "2rem", children: "How far an edge fades." },
          { name: "--anwyn-scroll-ring", light: "#262421", dark: "#eae7df", children: "The focus ring." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        While there is something to scroll, Tab stops at the area and the arrow keys, Page Up, Page Down, Home and End
        scroll it. The bar is hidden from screen readers, which have the browser&apos;s own scrolling.
      </p>
      <p className={p}>
        On a touch screen the device&apos;s own bar is used and nothing is drawn. In forced colours, and without
        scripts, the browser&apos;s bar is there too. On paper everything is shown.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The bar and the edges come and go at once, and pressing beside the bar goes straight there. The bar still
        follows, since you are the one who moves it.
      </p>
    </DocPage>
  );
}
