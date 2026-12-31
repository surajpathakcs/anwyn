import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { CompactDemo, PaginationDemo, RowDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "pagination") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Pagination">
        The row never changes width, so Next stays under your finger however often you press it. To go far, press the
        dots and type a page.
      </DocHeader>

      <PaginationDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        There are always as many cells, and each is wide enough for the longest number. When the current page is near an
        end, the place of the gap goes to more pages. One mark glides to the page you&apos;re on, and in the middle of a
        long list it&apos;s the numbers that glide under it.
      </p>
      <p className={p}>
        Give back a promise and the mark goes ahead while the page loads, with a quiet light round it if that takes more
        than a moment. If the page fails, the mark goes back to the last one that loaded. Pressed quickly, only the last
        page asked for counts.
      </p>

      <Blueprint slug="pagination">On page 5 and on page 6. The cells stay, and the numbers move by one.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="pagination" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Pagination } from "anwyn/pagination";

<Pagination label="Guests" pages={40} onPageChange={(page) => load(page)} />`}</Code>

      <h3 className={h3}>Real links</h3>
      <p className={p}>
        <C>hrefOf</C> makes every page a link, for search engines and for opening one in a new tab. Hand your
        router&apos;s own link to <C>render</C>. Without a router, a plain press calls <C>onPageChange</C> if there is
        one, and otherwise the browser goes there.
      </p>
      <Code>{`<Pagination render={<Link href="/" />} page={page} pages={40} hrefOf={(page) => \`/guests?page=\${page}\`} />`}</Code>

      <h3 className={h3}>Beside something else</h3>
      <p className={p}>
        It goes by its own room, not the window&apos;s. In a row of things it asks for as much as its numbers need.
      </p>
      <Code>{`<div className="flex items-center justify-between gap-6">
  <p>Photos</p>
  <Pagination label="Photos" pages={6} defaultPage={2} />
</div>`}</Code>
      <RowDemo />

      <h3 className={h3}>Short</h3>
      <p className={p}>
        When the numbers don&apos;t fit, it becomes a page you can type and how many there are. <C>compact</C> makes it
        so everywhere.
      </p>
      <Code>{`<Pagination compact pages={120} defaultPage={3} />`}</Code>
      <CompactDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "pages", type: "number", children: "How many pages there are." },
          { name: "defaultPage", type: "number", default: "1", children: "The page to start with." },
          {
            name: "page",
            type: "number",
            optional: true,
            children: "The page shown, from 1, if you keep track of it yourself.",
          },
          {
            name: "onPageChange",
            type: "(page) => void | Promise",
            optional: true,
            children: "Called with the page asked for. Give back a promise to show that it's loading.",
          },
          {
            name: "hrefOf",
            type: "(page) => string",
            optional: true,
            children: "Makes every page a real link to this address.",
          },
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
          { name: "around", type: "number", default: "1", children: "Pages on each side of the current one." },
          {
            name: "compact",
            type: '"auto" | boolean',
            default: '"auto"',
            children: '"3 of 40" in place of the numbers. On its own, only when they don\'t fit.',
          },
          { name: "label", type: "string", default: '"Pagination"', children: "Its name for screen readers." },
          {
            name: "labels",
            type: "{ previous, next, page, jump, of, now, failed }",
            optional: true,
            children: "Your own words for any of them.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-pages-color",
            light: "#171717",
            dark: "#ededed",
            children: "The mark, the arrows, and whatever is pointed at.",
          },
          { name: "--anwyn-pages-ink", light: "#ffffff", dark: "#171717", children: "The number on the mark." },
          { name: "--anwyn-pages-quiet", light: "#666666", dark: "#a1a1a1", children: "The other numbers." },
          {
            name: "--anwyn-pages-bed",
            light: "#171717 at 6.5%",
            dark: "#ededed at 9%",
            children: "Behind a number that's pointed at, and a field.",
          },
          { name: "--anwyn-pages-radius", light: "0.72em", dark: "0.72em", children: "The corners of a cell." },
        ]}
      />
      <p className={p}>
        Everything follows the font size. It&apos;s centred; <C>justify-start</C> or <C>justify-end</C> moves it.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a named navigation with a list of buttons or links, and the current page is marked as such. The page
        it goes to is said politely, and so is one that fails. At the first and the last page the arrow keeps the focus,
        and says it&apos;s off. A gap says which pages it stands for, and after Enter the focus is on the page you
        typed. Under a finger every cell is at least 44px.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The mark and the numbers change at once, and the light is a still ring.</p>
    </DocPage>
  );
}
