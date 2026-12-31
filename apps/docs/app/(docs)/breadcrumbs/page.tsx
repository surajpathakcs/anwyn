import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BreadcrumbsDemo, LinksDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "breadcrumbs") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Breadcrumbs">
        The way back up, always on one line. Give it less room and the middle folds into a menu; give the room back and
        it unfolds.
      </DocHeader>

      <BreadcrumbsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It never wraps and never hides where you are. The first crumb and the page you&apos;re on always stay, and of
        the ones between, the nearest to you stay longest. Only when even those two don&apos;t fit are their words cut
        short, the last before the first, and then pointing at them says them in full.
      </p>
      <p className={p}>
        It answers to its own room, not the window&apos;s, so it works in a sidebar or beside a button. What folds
        slides into the dots, and comes back out of them.
      </p>

      <Blueprint slug="breadcrumbs">Five crumbs in the room of three. Two are in the menu.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="breadcrumbs" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Breadcrumbs } from "anwyn/breadcrumbs";

<Breadcrumbs
  items={[
    { label: "Ashgrove", href: "/" },
    { label: "Guests", href: "/guests" },
    { label: "Morag Sinclair" },
  ]}
/>`}</Code>

      <h3 className={h3}>Your router&apos;s links, and your own separator</h3>
      <Code>{`<Breadcrumbs render={<Link href="/" />} separator="/" items={items} />`}</Code>
      <LinksDemo />

      <h3 className={h3}>For search engines</h3>
      <p className={p}>
        <C>structured</C> adds the path as JSON-LD, which search engines can show in place of your page&apos;s address.
        They need whole addresses, so give your site&apos;s as <C>base</C>. A crumb in the middle without <C>href</C> is
        left out of it.
      </p>
      <Code>{`<Breadcrumbs structured base="https://ashgrove.example" items={items} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ label, href?, icon?, onSelect? }[]",
            children: "The way here, from the top. The last is the page you're on.",
          },
          { name: "label", type: "string", default: '"Breadcrumbs"', children: "Its name for screen readers." },
          { name: "separator", type: "ReactNode", default: "a chevron", children: "What stands between two crumbs." },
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
          { name: "structured", type: "boolean", default: "false", children: "Adds the path for search engines." },
          {
            name: "base",
            type: "string",
            optional: true,
            children: "Your site's address, which makes the links in structured whole.",
          },
          {
            name: "labels",
            type: "{ more?: (count) => string }",
            optional: true,
            children: 'The name of the dots. Default "3 more pages".',
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-crumbs-color",
            light: "#171717",
            dark: "#ededed",
            children: "The page you're on, and whatever is pointed at.",
          },
          { name: "--anwyn-crumbs-quiet", light: "#666666", dark: "#a1a1a1", children: "The other crumbs." },
          {
            name: "--anwyn-crumbs-bed",
            light: "#171717 at 6.5%",
            dark: "#ededed at 9%",
            children: "Behind a crumb or a row that's pointed at.",
          },
          { name: "--anwyn-crumbs-paper", light: "#ffffff", dark: "#262626", children: "The menu's ground." },
        ]}
      />
      <p className={p}>Everything follows the font size.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a named navigation with a list, and the last crumb is marked as the current page. The dots are a menu
        button: Enter, Space or the down arrow opens it, the arrows, Home, End and typing a name move in it, and Escape
        closes it and gives the focus back. If the crumb that has the focus folds away, the focus goes to the dots, and
        if a press changes the trail in place, to the crumb you came to. Under a finger everything is at least 44px
        tall. Printed, all of it is there.
      </p>

      <h2 className={h2}>Without scripts</h2>
      <p className={p}>
        The server draws every crumb, on one line. If they don&apos;t fit, the ones in the middle are cut short first
        until the page is ready to fold them.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It folds and unfolds at once.</p>
    </DocPage>
  );
}
