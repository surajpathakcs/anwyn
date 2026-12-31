import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BookingDemo, ShapesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "links") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Links">
        Threads between things on the page. They hang with a little weight, follow whatever they&apos;re tied to, and
        swing after it when it moves.
      </DocHeader>

      <BookingDemo />

      <Blueprint slug="links">
        The ends move with the cards at once. The rest of the thread is left behind for a moment, and swings after them.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Use it to show how your app talks to other services, where data goes, or how one thing leads to another. Put a{" "}
        <C>Node</C> around each thing, wherever it is in your layout, and say which are linked. It finds the sides that
        look at each other and ties the threads there, evenly spaced.
      </p>
      <p className={p}>
        When something moves, by your code, a drag, a CSS animation, scrolling or another width of the window, its
        threads are drawn in the same frame. Two things a browser tells nobody of: an <C>el.animate()</C> that begins,
        and a rule that moves things because of something outside <C>Links</C>. Those it finds within a quarter of a
        second, and then keeps up. Brush past one with the mouse and it swings a little. Drops of light run along those
        that carry something, and one that fails comes apart and hangs.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="links" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Links, Node } from "anwyn/links";
import "anwyn/links.css";

<Links
  className="flex justify-between"
  links={[
    { from: "site", to: "house", flow: true },
    { from: "house", to: "kitchen", state: heard ? "idle" : "failed" },
  ]}
>
  <Node id="site" name="The website">…</Node>
  <Node id="house" name="The guest house" pull>…</Node>
  <Node id="kitchen" name="The kitchen">…</Node>
</Links>`}</Code>

      <h3 className={h3}>Other lines</h3>
      <p className={p}>
        A <C>curve</C> or a <C>step</C> for a drier diagram. A <C>label</C> goes on a tag in the middle.
      </p>
      <ShapesDemo />
      <Code>{`<Links
  shape="curve"
  links={[
    { from: "ask", to: "rooms", label: "is it free?" },
    { from: "ask", to: "prices", state: "busy" },
  ]}
>`}</Code>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Links</h3>
      <PropsTable
        rows={[
          {
            name: "links",
            type: "NodeLink[]",
            children: (
              <>
                Each with <C>from</C> and <C>to</C>, and if you like <C>flow</C> (true, or &quot;back&quot;),{" "}
                <C>label</C> and <C>state</C>: idle, busy or failed.
              </>
            ),
          },
          { name: "shape", type: '"thread" | "curve" | "step"', default: '"thread"', children: <>How the lines go.</> },
          {
            name: "labels",
            type: "Partial<LinksLabels>",
            default: "English",
            children: <>What the list for screen readers says: list, link, busy, failed.</>,
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: <>Which palette it uses.</>,
          },
        ]}
      />
      <h3 className={h3}>Node</h3>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: <>What links call it. It isn&apos;t an id in the page.</> },
          { name: "name", type: "string", default: "its id", children: <>What it&apos;s called when read out.</> },
          {
            name: "pull",
            type: "boolean",
            default: "false",
            children: <>Can be pulled about, and goes home when let go. A finger holds it for a moment first.</>,
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-links-thread", light: "#9b8c71", dark: "#6f6656", children: <>The thread.</> },
          { name: "--anwyn-links-twist", light: "#c9bb9f", dark: "#a89c85", children: <>The light on its turns.</> },
          { name: "--anwyn-links-light", light: "#c4841d", dark: "#f3cd85", children: <>What runs along it.</> },
          { name: "--anwyn-links-failed", light: "#a9563e", dark: "#cf8168", children: <>One that came apart.</> },
          { name: "--anwyn-links-width", light: "2.5px", children: <>How thick it is.</> },
          {
            name: "--anwyn-links-tag",
            light: "#fffefb",
            dark: "#262626",
            children: <>Behind a label. Also -tag-colour and -tag-line.</>,
          },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The lines are a picture, so they&apos;re also said in words: a list of what goes to what, with its label and
        state. Pulling is only for play: the card goes home by itself and nothing is kept, so it has no key and no stop
        for Tab, and nothing is lost without it. With reduced motion the threads are there at once, hang still, and the
        drops of light lie along them. When nothing moves, or it&apos;s out of view, it does no work.
      </p>
    </DocPage>
  );
}
