import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PhotoCredits,
  PropsTable,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ApproachDemo } from "./demo";
import { ApproachPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "approach") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Approach">
        A photo that comes towards you. Scroll, and it grows until it fills the window, where the words appear on it.
      </DocHeader>

      <ApproachDemo />

      <h2 id="what" className={h2}>
        What it does
      </h2>
      <p className={p}>
        The picture starts as a photo in the page. It lies at full size all along and is seen through a frame that
        opens, while it settles from a little larger, so it seems to come nearer.
      </p>
      <p className={p}>
        A title stands before it in two halves, which part as the frame opens. Near the end the picture darkens a little
        and your words rise onto it. Scroll on and the page continues.
      </p>

      <Blueprint slug="approach">The photo in the page, halfway open, and filling the window with its words.</Blueprint>

      <ApproachPlayground />

      <h2 className={h2}>Install</h2>
      <Install slug="approach" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Approach } from "anwyn/approach";
import "anwyn/approach.css";

<Approach media={<img src="/glen.jpg" alt="A road below green cliffs." />} title="The glen comes to you">
  <p>Four rooms under the cliffs.</p>
  <a href="/rooms">See the rooms</a>
</Approach>`}</Code>

      <h3 className={h3}>How it starts</h3>
      <p className={p}>
        <C>from</C> is the photo as it first stands. <C>length</C> is how much scrolling the way takes, in window
        heights.
      </p>
      <Code>{`<Approach media={photo} from={{ width: "80%", ratio: 0.8, radius: "2rem" }} length={2} shade={0.5} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "media", type: "ReactNode", children: "An img, next/image, video or any element. It covers." },
          { name: "children", type: "ReactNode", optional: true, children: "Over the picture once it is full." },
          {
            name: "title",
            type: "ReactNode",
            optional: true,
            children: "Large words, broken at a <br> or in the middle. Set as a second level heading.",
          },
          {
            name: "from",
            type: "{ width?, ratio?, radius? }",
            default: '"min(60%, 40rem)", 1.5, "1em"',
            children: "The photo as it starts. A percentage is of the window's width.",
          },
          { name: "length", type: "number", default: "1.5", children: "Scrolling it takes, 0.25 to 6 windows." },
          { name: "shade", type: "number", default: "0.35", children: "How dark under the words, 0 to 1." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "The title over the page." },
        ]}
      />
      <p className={p}>All other props go to the section.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-approach-ink", light: "#171717", dark: "#ededed", children: "The title over the page." },
          {
            name: "--anwyn-approach-light",
            light: "#ffffff",
            dark: "#ffffff",
            children: "The title and words over the picture.",
          },
          { name: "--anwyn-approach-dark", light: "#14130f", dark: "#14130f", children: "The shade." },
        ]}
      />
      <p className={p}>
        Give it the full width of the window. An ancestor with <C>overflow: hidden</C> stops the picture from holding
        still; use <C>overflow: clip</C> there instead.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The title is read once, as a heading, and the picture by its <C>alt</C> text. The words can only be reached
        while they can be seen, so Tab passes them by until the page has scrolled that far. Words taller than the window
        scroll on as usual. A video plays without sound, and only while it is in view.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The picture is at full width at once, with the title above it and the words below, and the section is no taller
        than what it holds. A video does not start by itself. Print and pages without scripts get the same.
      </p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p29.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
