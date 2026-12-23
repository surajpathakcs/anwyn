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
      <Install slug="dock" />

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

      <h3 className={h3}>With the icons you already have</h3>
      <p className={p}>
        Give an item a <C>tint</C> and a plain line icon becomes a finished tile. <C>apart</C> draws a fine line before
        it. This one stands down a side.
      </p>
      <Code>{`<Dock
  side="left"
  label="Pages"
  items={[
    { id: "home", label: "Home", tint: "#2f7d5b", icon: <House />, href: "/" },
    { id: "work", label: "Work", tint: "#3568d4", icon: <Briefcase />, href: "/work" },
    { id: "mail", label: "Write to me", tint: "#7a4fc0", icon: <Mail />, href: "/contact", apart: true },
  ]}
/>`}</Code>
      <SideDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, label, icon, tint?, apart?, href?, onSelect?, current?, badge? }[]",
            children:
              "The icons, in order. Each icon is a square svg or img that fills its tile, or sits small and white on a tint.",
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
          { name: "--anwyn-dock-size", light: "3.5em", dark: "3.5em", children: "An icon at rest." },
          { name: "--anwyn-dock-pad", light: "0.625em", dark: "0.625em", children: "The bed round the icons." },
          {
            name: "--anwyn-dock-round",
            light: "27%",
            dark: "27%",
            children: "The tiles' corners. 46% where the browser draws smooth corners.",
          },
          {
            name: "--anwyn-dock-colour",
            light: "#1d1c1a",
            dark: "#f4f2ec",
            children: "The dot, the line between groups and the focus ring.",
          },
          { name: "--anwyn-dock-bed", light: "white at 34%", dark: "#1e1e20 at 42%", children: "The glass." },
          { name: "--anwyn-dock-rim", light: "white at 85%", dark: "white at 34%", children: "Its lit edge." },
          {
            name: "--anwyn-dock-light",
            light: "white at 55%",
            dark: "white at 20%",
            children: "The pool of light under the mouse.",
          },
          {
            name: "--anwyn-dock-line",
            light: "#14120f at 10%",
            dark: "black at 35%",
            children: "The hairline round the glass.",
          },
          { name: "--anwyn-dock-tile", light: "#f2f0ea", dark: "#35353a", children: "Behind a clear icon." },
          { name: "--anwyn-dock-pill", light: "#1c1b19 at 78%", dark: "#3a3a3e at 78%", children: "The name's pill." },
          { name: "--anwyn-dock-ink", light: "#fff", dark: "#fff", children: "Words on the pill." },
          { name: "--anwyn-dock-badge", light: "#d92d20", dark: "#d92d20", children: "The count." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A named list of real links and buttons. Tab reaches each; the arrows move along, Home and End go to the ends.
        The focused icon swells and is named as if pointed at. A tap chooses without swelling.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing swells or hops. The name still shows, and moves at once.</p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg"]} />
    </DocPage>
  );
}
