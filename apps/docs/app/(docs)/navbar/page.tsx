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
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { NavbarDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "navbar") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Navbar">
        Go from Rooms to Island and back. One sheet moves and changes shape under the bar, and what was in it leaves the
        way you came.
      </DocHeader>

      <NavbarDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A soft mark follows the pointer or the focus along the links and rests on the current one. The bar is clear at
        the top of the page and gains a frosted ground once you scroll. With little room, measured from the bar and not
        the window, it becomes a two line button and a menu that fills the screen.
      </p>

      <Blueprint slug="navbar">The sheet on its way from one panel to the next.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="navbar" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import Link from "next/link";
import { Navbar } from "anwyn/navbar";

<Navbar
  render={<Link href="/" />}
  brand={<Link href="/">Ashgrove</Link>}
  labels={{ open: "Open menu", close: "Close menu" }}
  items={[
    { id: "rooms", label: "Rooms", panel: <Rooms /> },
    { id: "journal", label: "Journal", href: "/journal", current: true },
  ]}
  end={<Link href="/book">Book</Link>}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "brand", type: "ReactNode", children: "The site's name or mark, at the start." },
          { name: "items", type: "{ id, label, href?, current?, panel? }[]", children: "The entries, in order." },
          { name: "labels", type: "{ open, close }", children: "Names of the phone menu's button." },
          { name: "end", type: "ReactNode", optional: true, children: "At the end of the bar, on a phone too." },
          { name: "label", type: "string", default: '"Main"', children: "The navigation's name." },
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
          { name: "sticky", type: "boolean", default: "true", children: "Whether it stays at the top." },
          {
            name: "hideOnScroll",
            type: "boolean",
            default: "false",
            children: "Slides away going down, back going up.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the <C>header</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-navbar-color", light: "#171717", dark: "#ededed", children: "Words." },
          { name: "--anwyn-navbar-quiet", light: "#666666", dark: "#a1a1a1", children: "Links at rest." },
          { name: "--anwyn-navbar-bed", light: "#171717 at 6.5%", dark: "#ededed at 9%", children: "The mark." },
          { name: "--anwyn-navbar-line", light: "#171717 at 10%", dark: "#ededed at 12%", children: "Hairlines." },
          { name: "--anwyn-navbar-frost", light: "#ffffff at 76%", dark: "#171717 at 76%", children: "Once scrolled." },
          { name: "--anwyn-navbar-ground", light: "#ffffff", dark: "#171717", children: "The phone menu." },
          { name: "--anwyn-navbar-sheet", light: "#ffffff", dark: "#242424", children: "The sheet." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        An entry with a panel is a button that says whether it&apos;s open. Enter, Space or a click opens it, the down
        arrow opens it and goes in, Tab walks through the panel and on, and Escape closes it and returns the focus. In
        the phone menu the focus stays inside and the page doesn&apos;t scroll behind it.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The mark, the sheet and the menu change at once.</p>
      <PhotoCredits files={["p1043.jpg", "p1018.jpg", "p1050.jpg", "p28.jpg"]} />
    </DocPage>
  );
}
