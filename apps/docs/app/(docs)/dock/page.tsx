import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  PhotoCredits,
  PropsTable,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { HouseDemo, SideDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "dock") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Dock">
        Icons that swell towards the mouse and make room for each other. Run along the row, or slide a finger along it
        and let go on one.
      </DocHeader>

      <HouseDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Each icon&apos;s size depends on how far the mouse is from where that icon rests, so nothing jitters, and the
        one under the mouse stays under it. The bed grows with them. One name travels from icon to icon.
      </p>

      <Blueprint slug="dock">The third icon pointed at, and its neighbours making room.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Dock } from "anwyn/dock";
import "anwyn/dock.css";
import Link from "next/link";

<Dock
  label="Main"
  as={Link}
  items={[
    { id: "home", label: "Home", icon: <Home />, href: "/", current: true },
    { id: "post", label: "Post", icon: <Post />, href: "/post", badge: 3 },
    { id: "search", label: "Search", icon: <Search />, onSelect: openSearch },
  ]}
/>`}</Code>
      <p className={p}>
        It doesn&apos;t place itself. Fix it to an edge of the page yourself, and leave room on the far side for the
        swell and the name.
      </p>

      <h3 className={h3}>Down a side</h3>
      <Code>{`<Dock side="left" label="Out of doors" items={places} />`}</Code>
      <SideDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, label, icon, href?, onSelect?, current?, badge? }[]",
            children: "The icons, in order. Each icon is a square svg or img.",
          },
          { name: "label", type: "string", children: "The dock's name for screen readers." },
          { name: "as", type: "ElementType", default: '"a"', children: "The component links are rendered with." },
          {
            name: "magnify",
            type: "number",
            default: "1.7",
            children: "How large the pointed icon grows. 1 for none.",
          },
          { name: "reach", type: "number", default: "2.5", children: "How far the swell reaches, in icon widths." },
          {
            name: "side",
            type: '"bottom" | "left" | "right"',
            default: '"bottom"',
            children: "Which edge it sits by, and so which way it grows.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the <C>nav</C> element.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-dock-size", light: "3em", dark: "3em", children: "An icon at rest." },
          { name: "--anwyn-dock-pad", light: "0.5em", dark: "0.5em", children: "The bed round the icons." },
          { name: "--anwyn-dock-colour", light: "#262421", dark: "#eae7df", children: "The name's pill and the dot." },
          { name: "--anwyn-dock-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the pill." },
          { name: "--anwyn-dock-bed", light: "#fbfaf6 at 66%", dark: "#262421 at 62%", children: "The frosted bed." },
          { name: "--anwyn-dock-line", light: "#262421 at 12%", dark: "#eae7df at 14%", children: "Its hairline." },
          { name: "--anwyn-dock-tile", light: "#e6e3da", dark: "#3a3833", children: "Behind a clear icon." },
          { name: "--anwyn-dock-badge", light: "#a8452f", dark: "#e08a72", children: "The count." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A named list of real links and buttons. Tab reaches each; the arrows move along, Home and End go to the ends.
        The focused icon swells and is named as if pointed at. A tap chooses without swelling.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing swells or hops. The name still shows, and moves at once.</p>
      <PhotoCredits files={["p1018.jpg"]} />
    </DocPage>
  );
}
