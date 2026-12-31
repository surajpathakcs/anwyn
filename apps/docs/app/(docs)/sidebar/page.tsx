import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { SidebarDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "sidebar") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Sidebar">
        Fold the menu and watch the icons: they stay where they are while the words are drawn back behind them. Then
        rest on Rooms.
      </DocHeader>

      <SidebarDemo />

      <p className="mt-3 text-sm">
        <a href="/frames/sidebar" target="_blank" rel="noreferrer" className="text-muted hover:text-foreground">
          Open it full screen<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A column at the side of your app that folds to its icons, with Ctrl or Cmd and B or with your own button. One
        soft bed glides to the current item and a quieter one follows the mouse. Folders open in place.
      </p>
      <p className={p}>
        Folded, a folder opens its items in a small card beside it, and any other item shows its name the same way. A
        name too long for its row does too. Under 48em of window the column becomes a drawer behind a button, which you
        can pull closed with a finger.
      </p>

      <Blueprint slug="sidebar">Open and folded: every row keeps its height, every icon its place.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="sidebar" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import Link from "next/link";
import { Sidebar } from "anwyn/sidebar";

<div style={{ display: "flex" }}>
  <Sidebar
    render={<Link href="/" />}
    remember="office-menu"
    brand="Ashgrove"
    groups={[
      {
        title: "The house",
        items: [
          { id: "today", label: "Today", href: "/", icon: <Clock />, current: true },
          { id: "rooms", label: "Rooms", icon: <Bed />, items: [{ id: "loft", label: "The Loft", href: "/loft" }] },
        ],
      },
    ]}
  />
  <main>{children}</main>
</div>`}</Code>
      <p className={p}>
        With <C>data-anwyn-contained</C> the Sidebar lives inside a box of your own, such as a framed preview or a panel
        of a larger page. It takes the box&apos;s height, turns into a drawer by the box&apos;s width, and the drawer
        stays inside it. The box needs <C>container-type: inline-size</C> and <C>position: relative</C>.
      </p>
      <Code>{`<div style={{ containerType: "inline-size", position: "relative", display: "flex", height: 480 }}>
  <Sidebar data-anwyn-contained="" groups={groups} />
</div>`}</Code>
      <p className={p}>
        To open the drawer from a button of your own, hold <C>open</C> and <C>onOpenChange</C>. The built in button has
        the class <C>anwyn-sidebar-toggle</C> if you want to hide it.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "groups", type: "{ title?, items }[]", children: "The entries, in groups." },
          {
            name: "items",
            type: "{ id, label, href?, onSelect?, icon?, badge?, current?, items? }[]",
            optional: true,
            children: "Inside a group. An item with items is a folder, one level deep.",
          },
          { name: "label", type: "string", default: '"Main"', children: "The navigation's name." },
          { name: "brand", type: "ReactNode", optional: true, children: "At the top." },
          { name: "brandSmall", type: "ReactNode", optional: true, children: "Takes its place when folded." },
          { name: "end", type: "ReactNode", optional: true, children: "At the foot. Put the picture first." },
          { name: "collapsed", type: "boolean", optional: true, children: "Folds it, when you hold the state." },
          { name: "defaultCollapsed", type: "boolean", default: "false", children: "Whether it starts folded." },
          { name: "onCollapsedChange", type: "(collapsed) => void", optional: true, children: "Ctrl or Cmd with B." },
          { name: "remember", type: "string", optional: true, children: "A localStorage key for the folding." },
          { name: "open", type: "boolean", optional: true, children: "The drawer, on a phone." },
          { name: "onOpenChange", type: "(open) => void", optional: true, children: "The drawer asks." },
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
          { name: "labels", type: "{ open?, close?, holds? }", optional: true, children: "The words it says." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root <C>div</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-sidebar-width", light: "16em", dark: "16em", children: "The open column." },
          { name: "--anwyn-sidebar-height", light: "100dvh", dark: "100dvh", children: "Its height in the window." },
          { name: "--anwyn-sidebar-color", light: "#171717", dark: "#ededed", children: "Words." },
          { name: "--anwyn-sidebar-quiet", light: "#666666", dark: "#a1a1a1", children: "Items at rest." },
          { name: "--anwyn-sidebar-ground", light: "#f6f6f6", dark: "#1e1e1e", children: "The column." },
          { name: "--anwyn-sidebar-card", light: "#ffffff", dark: "#262626", children: "The card." },
          { name: "--anwyn-sidebar-bed", light: "#171717 at 8.5%", dark: "#ededed at 11%", children: "Current item." },
          { name: "--anwyn-sidebar-hover", light: "#171717 at 4.5%", dark: "#ededed at 6%", children: "Under mouse." },
          { name: "--anwyn-sidebar-line", light: "#171717 at 13%", dark: "#ededed at 15%", children: "Hairlines." },
          { name: "--anwyn-sidebar-scrim", light: "#14120f at 40%", dark: "#000000 at 55%", children: "Behind it." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A named navigation with real lists and links. The current one says it&apos;s the current page. Folders are
        buttons that say whether they&apos;re open. Folded items keep their names, and a folded folder says when it
        holds the current page. Enter or Space on a folded folder opens its card and goes in; Escape comes back. The
        drawer keeps the focus, closes on Escape or a press outside, and returns the focus. Ctrl or Cmd with B folds the
        column, unless you are typing.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The column, the folders, the beds and the drawer change at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        With <C>remember</C>, server rendered pages carry a tiny inline script that folds the column before the first
        paint. A strict content security policy will block it, and the column then folds once the page is running.
      </p>
    </DocPage>
  );
}
