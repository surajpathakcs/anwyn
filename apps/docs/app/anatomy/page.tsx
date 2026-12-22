import type { Metadata } from "next";
import { Anatomy } from "anwyn/anatomy";
import "anwyn/anatomy.css";
import { Blueprint, C, Code, DocHeader, DocPage, PhotoCredits, PropsTable, Table, VarsTable, h2, h3, p } from "../_site/doc";
import { pieces } from "../_site/registry";
import { ControlledDemo, RowDemo } from "./demos";

const piece = pieces.find((x) => x.slug === "anatomy") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Anatomy">
        Wrap any element and Anwyn draws its real measurements over it: its size, its padding and the gaps between its children. Your markup gets no
        wrapper.
      </DocHeader>

      <div className="mt-12 px-4 pb-10">
        <Anatomy show="always" name="card">
          <article className="mx-auto mt-16 flex w-full max-w-[18rem] flex-col gap-4 rounded-xl border border-rule bg-background p-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- a fixed sample photo; the page measures the element, not the loader */}
            <img
              src="/samples/p1050.jpg"
              width={900}
              height={1100}
              alt="Pale sea stacks in a dark green cove under a cloudy sky"
              className="aspect-[4/3] w-full rounded-lg object-cover"
              data-anwyn-measure="photo"
            />
            <div className="flex flex-col gap-1">
              <h3 className="font-medium">The cove, early</h3>
              <p className="text-sm text-muted">Sea stacks under a low sky</p>
            </div>
          </article>
        </Anatomy>
      </div>

      <Blueprint slug="anatomy">
        The numbers are read from the live element: its box, its padding and the space between its children. The drawing sits in its own layer above the
        page, so your markup gains no wrapper.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Anatomy measures what the browser laid out: the size of the element, its padding, and the space you can see between its children. When anything
        changes, it draws again, so the numbers are always the ones on screen right now.
      </p>
      <p className={p}>
        It adds nothing around your element. The drawing lives in a layer above the page, so selectors like <C>:last-child</C> and the layout around the
        element stay exactly as they were.
      </p>
      <p className={p}>
        By default the drawing shows while the pointer is over the element or keyboard focus is inside it. You can also show it always, or show it when you
        say so.
      </p>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <p className={p}>
        Anwyn needs React 19 or later, with React DOM. Import the styles once, anywhere: in your root layout, or next to the component.
      </p>
      <Code>{`import "anwyn/anatomy.css";`}</Code>

      <h2 className={h2}>Usage</h2>
      <h3 className={h3}>Basic</h3>
      <p className={p}>Wrap one element. Hover it to see its measurements.</p>
      <Code>{`
import { Anatomy } from "anwyn/anatomy";

<Anatomy>
  <button className="rounded-full border px-4 py-2">Save</button>
</Anatomy>
      `}</Code>
      <RowDemo />
      <h3 className={h3}>Always shown</h3>
      <p className={p}>Show the drawing whenever the element is on screen. It traces itself in the first time.</p>
      <Code>{`<Anatomy show="always">…</Anatomy>`}</Code>
      <h3 className={h3}>Marking parts</h3>
      <p className={p}>
        Put <C>data-anwyn-measure</C> on any descendant to draw its box and size. The value becomes its name.
      </p>
      <Code>{`
<Anatomy>
  <article>
    <img data-anwyn-measure="avatar" src="…" alt="…" />
  </article>
</Anatomy>
      `}</Code>
      <h3 className={h3}>Units and depth</h3>
      <p className={p}>
        <C>unit=&quot;rem&quot;</C> writes the numbers in rem. <C>depth={"{0}"}</C> draws the element only, without its children and the gaps between them.
      </p>
      <Code>{`<Anatomy unit="rem" depth={0}>…</Anatomy>`}</Code>
      <h3 className={h3}>Controlled</h3>
      <p className={p}>
        Give <C>open</C> to drive the drawing yourself, here from a checkbox. Hovering and focus then only call <C>onOpenChange</C>.
      </p>
      <Code>{`
const [open, setOpen] = useState(true);

<Anatomy open={open}>
  <form className="flex flex-col gap-2 p-4">…</form>
</Anatomy>
<label>
  <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
  Show measurements
</label>
      `}</Code>
      <ControlledDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactElement",
            children: (
              <>
                The one element to measure. Anatomy attaches a ref to it and renders nothing around it, so your layout and your selectors are untouched. It
                must be a DOM element, or a component that passes <C>ref</C> on to its root element.
              </>
            ),
          },
          {
            name: "show",
            type: '"hover" | "always"',
            default: '"hover"',
            children: (
              <>
                When the drawing shows. &quot;hover&quot;: while the pointer is over the element or keyboard focus is inside it. &quot;always&quot;: whenever the
                element is on screen.
              </>
            ),
          },
          {
            name: "open",
            type: "boolean",
            default: "undefined",
            children: (
              <>
                Whether the drawing shows. Give it to control the drawing yourself (with <C>onOpenChange</C>); <C>show</C> then only decides when{" "}
                <C>onOpenChange</C> is called.
              </>
            ),
          },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            default: "undefined",
            children: "Called when hovering or focusing asks to show (true) or hide (false) the drawing.",
          },
          {
            name: "depth",
            type: "0 | 1",
            default: "1",
            children: (
              <>
                How much to draw. 0: the element only (size, padding, handles). 1: also the outlines of its child elements and the gaps between them.
                Descendants marked with <C>data-anwyn-measure</C> are always drawn.
              </>
            ),
          },
          {
            name: "unit",
            type: '"px" | "rem"',
            default: '"px"',
            children: 'Units for the numbers. "px": CSS pixels. "rem": CSS pixels divided by the root font size.',
          },
          {
            name: "name",
            type: "string",
            default: "the tag name",
            children: <>The name at the start of the note line. Default: the element&apos;s tag name, such as &quot;button&quot;.</>,
          },
          {
            name: "note",
            type: "boolean",
            default: "true",
            children: "Whether to write the note line under the element (name, size, padding, layout, gap, unit).",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: 'Which palette the drawing uses. "auto" follows the visitor\'s system setting.',
          },
          {
            name: "className",
            type: "string",
            default: "undefined",
            children: (
              <>
                Class names for the drawing&apos;s root. Use it to set <C>--anwyn-an-*</C> variables.
              </>
            ),
          },
          {
            name: "style",
            type: "CSSProperties",
            default: "undefined",
            children: (
              <>
                Inline style for the drawing&apos;s root. Use it to set <C>--anwyn-an-*</C> variables.
              </>
            ),
          },
          {
            name: "container",
            type: "Element | null",
            default: "document.body",
            children: (
              <>
                Where the drawing is mounted. Pass the dialog or popover element when the measured element is inside a modal <C>&lt;dialog&gt;</C> or a
                popover, which sit above the rest of the page.
              </>
            ),
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-an-accent", light: "#6d8fb3", dark: "#8eabc9", children: "The element's outline, the corner handles, marked descendants." },
          { name: "--anwyn-an-soft", light: "rgb(109 143 179 / 0.12)", dark: "rgb(142 171 201 / 0.14)", children: "The padding tint." },
          { name: "--anwyn-an-line", light: "#9a968d", dark: "#625f58", children: "Dimension lines, the content edge, child outlines." },
          { name: "--anwyn-an-hatch", light: "rgb(154 150 141 / 0.7)", dark: "rgb(98 95 88 / 0.8)", children: "The hatching in gaps." },
          { name: "--anwyn-an-label", light: "#6b675f", dark: "#8f8b83", children: "The numbers and the note." },
          { name: "--anwyn-an-paper", light: "#f6f4ee", dark: "#171715", children: "The small chip behind each number." },
          { name: "--anwyn-an-handle", light: "#ffffff", dark: "#171715", children: "Inside of the corner handles." },
          {
            name: "--anwyn-an-font",
            light: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
            children: "The numbers' font. Keep it monospace: the chips are sized for 0.62em per character.",
          },
          { name: "--anwyn-an-font-size", light: "10px", children: "The numbers' size. Must be in px." },
          { name: "--anwyn-an-z", light: "1000", children: "Stacking order of the drawing layer." },
        ]}
      />
      <p className={p}>
        The drawing lives in a layer at the end of the page, not inside your element, so set these variables with <C>className</C> or <C>style</C> on
        Anatomy, or on <C>.anwyn-an</C> in your stylesheet, not on a parent of the element.
      </p>
      <p className={p}>Keep the font monospace: the number chips are sized for it.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The wrapped element is exactly your child, in the same place, with the same attributes, name and role. The drawing is hidden from screen readers,
        holds nothing focusable and sits at the end of the page, so it is never read, not even its numbers. Nothing is announced when it shows. The
        measurements are a visual aid and are not needed to use the element.
      </p>
      <p className={p}>
        Anatomy adds nothing focusable and never moves focus. An element with nothing focusable inside can only show its drawing to keyboard users with{" "}
        <C>show=&quot;always&quot;</C> or <C>open</C>.
      </p>
      <Table
        head={["Key", "What it does"]}
        rows={[["Tab", "Tab into the element to see its drawing (hover mode). It has no keys of its own."]]}
      />
      <p className={p}>
        On touch, pressing the element shows the drawing and it stays for two seconds after the finger lifts. Taps and scrolls work as usual: Anatomy sets
        no <C>touch-action</C> and the drawing never takes pointer events.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        With reduced motion the drawing appears complete at once, like a finished spec sheet: every line, number and handle in place, nothing tracing or
        fading. It disappears at once when you leave. It still follows the element, because that is information, not motion.
      </p>

      <h2 className={h2}>Notes</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85">
        <li>
          The gap numbers are the space you see between boxes, margins included. The note shows the CSS <C>gap</C> property.
        </li>
        <li>
          With transforms, the lines follow the box as drawn on screen while the numbers stay the element&apos;s own CSS size, so a card scaled to 1.05 on
          hover still reads 320. A rotated element gets its axis-aligned bounds; the drawing doesn&apos;t rotate with it. Anatomy measures transform
          animations at the next change it can see, so for a steady drawing measure elements at rest.
        </li>
        <li>
          Inside a modal <C>&lt;dialog&gt;</C> or a popover, pass the element as <C>container</C>; otherwise the drawing renders under it.
        </li>
        <li>
          Content that rewrites its own inline styles every frame makes Anatomy measure every frame while it is shown.
        </li>
        <li>
          Measures with <C>getBoundingClientRect</C> and <C>getComputedStyle</C>, follows changes with <C>ResizeObserver</C>, <C>MutationObserver</C> and the
          page&apos;s scroll; costs nothing while hidden.
        </li>
      </ul>

      <PhotoCredits files={["p1050.jpg"]} />
    </DocPage>
  );
}
