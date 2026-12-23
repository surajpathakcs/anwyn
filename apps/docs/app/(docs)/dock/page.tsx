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
        Drops of glass in a capsule that bends whatever is behind it. Run along the row, or slide a finger along it and
        let go on one.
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
        Over a photograph give it <C>theme=&quot;dark&quot;</C>, for white icons on the clearest glass. In Chrome and
        Edge the rim bends what is behind it. Other browsers show frosted glass. It doesn&apos;t place itself. Fix it to
        an edge of the page yourself, and leave room on the far side for the swell and the name.
      </p>

      <h3 className={h3}>With the icons you already have</h3>
      <p className={p}>
        Any svg that draws in <C>currentColor</C> will do, and solid shapes read best on glass. A <C>tint</C> colours
        its drop, and <C>apart</C> draws a fine line before it. An <C>img</C> fills the drop.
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
            children: "The icons, in order.",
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
          { name: "--anwyn-dock-size", light: "3.5em", dark: "3.5em", children: "A drop at rest." },
          { name: "--anwyn-dock-pad", light: "0.75em", dark: "0.75em", children: "The capsule round the drops." },
          { name: "--anwyn-dock-round", light: "50%", dark: "50%", children: "The drops' corners." },
          { name: "--anwyn-dock-ink", light: "#1c1c1e", dark: "#fff", children: "The icons and the name." },
          {
            name: "--anwyn-dock-colour",
            light: "#1c1c1e",
            dark: "#fff",
            children: "The dot, the line between groups and the focus ring.",
          },
          {
            name: "--anwyn-dock-bed",
            light: "white at 30%",
            dark: "#16181c at 30%",
            children: "The capsule's own tint. Less is clearer.",
          },
          { name: "--anwyn-dock-drop", light: "white at 62%", dark: "white at 17%", children: "The drops' tint." },
          {
            name: "--anwyn-dock-rim",
            light: "white at 95%",
            dark: "white at 80%",
            children: "The light on every edge.",
          },
          {
            name: "--anwyn-dock-light",
            light: "white at 60%",
            dark: "white at 28%",
            children: "The pool of light under the mouse.",
          },
          {
            name: "--anwyn-dock-edge",
            light: "black at 9%",
            dark: "black at 16%",
            children: "The hairline round the capsule.",
          },
          { name: "--anwyn-dock-pill", light: "white at 72%", dark: "#28282c at 50%", children: "The name's glass." },
          {
            name: "--anwyn-dock-solid",
            light: "#f2f2f4",
            dark: "#2c2c30",
            children: "In place of glass, for visitors who ask for less transparency.",
          },
          { name: "--anwyn-dock-badge", light: "#ff3b30", dark: "#ff3b30", children: "The count." },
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
