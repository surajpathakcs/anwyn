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
import { ContactDemo, SideDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "dock") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Dock">
        A row of icons on frosted glass that swell towards the mouse, as on a Mac. Here it holds the ways to reach you.
      </DocHeader>

      <ContactDemo />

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

<Dock
  label="Contact"
  items={[
    { id: "mail", label: "Mail", icon: <Envelope />, tint: "#0a84ff", href: "mailto:you@example.com" },
    { id: "github", label: "GitHub", icon: <GitHub />, tint: "#1b1f24", href: "https://github.com/you" },
    { id: "resume", label: "Résumé", icon: <img src="/resume-icon.png" alt="" />, href: "/resume.pdf", apart: true },
  ]}
/>`}</Code>
      <p className={p}>
        In Chrome and Edge the rim bends what is behind it a little. Other browsers show plain frosted glass. It
        doesn&apos;t place itself. Fix it to an edge of the page yourself, and leave room on the far side for the swell
        and the name.
      </p>

      <h3 className={h3}>With the icons you already have</h3>
      <p className={p}>
        A <C>tint</C>, a colour or any gradient, puts a one-colour icon in white on a tile. Without one, a picture fills
        the tile. <C>apart</C> draws a fine line before it.
      </p>
      <Code>{`<Dock
  side="left"
  label="Elsewhere"
  items={[
    { id: "github", label: "GitHub", tint: "#1b1f24", icon: <GitHub />, href: "https://github.com/you", current: true },
    { id: "linkedin", label: "LinkedIn", tint: "#0a66c2", icon: <LinkedIn />, href: "https://linkedin.com/in/you" },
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
          {
            name: "as",
            type: "ElementType",
            default: '"a"',
            children: "The component each link is rendered with. In a server component, use render.",
          },
          {
            name: "render",
            type: "ReactElement",
            optional: true,
            children:
              "A finished link to make each one from, such as <Link href='/' />. Works from a server component.",
          },
          {
            name: "magnify",
            type: "number",
            default: "1.6",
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
          { name: "--anwyn-dock-pad", light: "0.5em", dark: "0.5em", children: "The glass round the icons." },
          {
            name: "--anwyn-dock-round",
            light: "22.5%",
            dark: "22.5%",
            children: "The icons' corners. 38% where the browser draws smooth ones.",
          },
          { name: "--anwyn-dock-bed", light: "#f6f6f8 at 42%", dark: "#28282c at 42%", children: "The glass." },
          { name: "--anwyn-dock-rim", light: "white at 55%", dark: "white at 22%", children: "Its lit edge." },
          {
            name: "--anwyn-dock-edge",
            light: "black at 12%",
            dark: "black at 45%",
            children: "The hairline round it.",
          },
          { name: "--anwyn-dock-tile", light: "#fff", dark: "#2c2c2e", children: "Behind a clear icon." },
          { name: "--anwyn-dock-pill", light: "#f6f6f8 at 78%", dark: "#2c2c30 at 78%", children: "The name's glass." },
          { name: "--anwyn-dock-ink", light: "#1d1d1f", dark: "#f5f5f7", children: "The name." },
          {
            name: "--anwyn-dock-color",
            light: "#1d1d1f",
            dark: "#f5f5f7",
            children: "The dot, the line between groups and the focus ring.",
          },
          {
            name: "--anwyn-dock-solid",
            light: "#f2f2f4",
            dark: "#2c2c2e",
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
      <PhotoCredits files={["p1018.jpg"]} />
    </DocPage>
  );
}
