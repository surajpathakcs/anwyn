import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { EdgeField, EdgeKinds, EdgeRooms, EdgeWork } from "./demo";

const piece = pieces.find((x) => x.slug === "edge") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Edge">
        Light that runs along an edge as it would on metal, and means something: this one is being worked on, and now
        it&apos;s done.
      </DocHeader>

      <EdgeWork />

      <h2 className={h2}>A field being filled in</h2>
      <p className={p}>
        With <C>when=&quot;busy&quot;</C> it reads <C>aria-busy</C> from your element. When the work ends the light
        closes round the edge once, and goes. Work that&apos;s over in a moment has no light at all.
      </p>
      <EdgeField />

      <h2 className={h2}>The edge nearest your hand</h2>
      <p className={p}>
        <C>pointer</C> lights the part of the edge that&apos;s closest to the mouse, like a lamp you carry past. With
        the keyboard it finds what has the focus. A finger gets a plain card.
      </p>
      <EdgeRooms />

      <h2 className={h2}>Two slower lights</h2>
      <EdgeKinds />

      <Blueprint slug="edge">
        The light walks the edge at one speed, so a round corner takes as long as it is.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="edge" />
      <Code>{`import { Edge } from "anwyn/edge";
import "anwyn/edge.css";

<Edge when="busy">
  <article aria-busy={working}>...</article>
</Edge>`}</Code>

      <h2 className={h2} id="props">
        Props
      </h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactElement",
            children: "One element. Its size and corners are read, and followed.",
          },
          {
            name: "kind",
            type: '"glint" | "ember" | "tide" | "pointer"',
            default: '"glint"',
            children: "What the light is like.",
          },
          {
            name: "when",
            type: '"always" | "hover" | "busy" | "once"',
            default: '"always"',
            children:
              "Always, under the pointer or with the focus inside, while aria-busy is true, or one time round when it's first seen.",
          },
          { name: "colour", type: "string", optional: true, children: "Any CSS colour. Each kind has its own." },
          { name: "width", type: "number", default: "2", children: "How wide the lit edge is, in whole px." },
          {
            name: "pace",
            type: "number",
            default: "1",
            children: "How fast. A glint runs 240 px in a second, on a button and on a page alike.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Light, dark, or your site's.",
          },
          { name: "ref", type: "Ref<HTMLDivElement>", optional: true, children: "The element round yours." },
        ]}
      />
      <p className={p}>All other props go to the element round yours.</p>

      <h2 className={h2}>Not on everything</h2>
      <p className={p}>
        A light says: look here. On two things it says it half as well, and on ten it says nothing. Keep it to one, or
        two, at a time. It stops when it&apos;s out of view or the tab is hidden.
      </p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        <C>--anwyn-edge-light</C> is the light, <C>--anwyn-edge-hot</C> its brightest point, and{" "}
        <C>--anwyn-edge-glow</C>, from 0 to 1, how much of it falls on what&apos;s near. The glow reaches 24 px past
        your element, and less where the page ends. Edge is a block: round a button, give it <C>w-fit</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The light is only to be seen, so say the same in words: a status line for work, <C>aria-current</C> or a check
        for what&apos;s chosen. It never takes a press, and it isn&apos;t a focus ring. With forced colours it&apos;s
        left out.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The whole edge is softly lit for as long as the light would be there. <C>once</C> shows nothing.
      </p>
    </DocPage>
  );
}
