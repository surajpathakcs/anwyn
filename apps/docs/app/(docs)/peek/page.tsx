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
import { PeekDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "peek") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Peek">
        A list of work. Point at a line and its picture comes to your hand. Run down the list, then stop near an edge of
        the window.
      </DocHeader>

      <PeekDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The picture follows the mouse with a little weight and leans as it goes sideways. All the pictures lie in one
        strip, so going down the list slides them past, and the frame takes the shape of each.
      </p>
      <p className={p}>
        Where there is no mouse to follow, on touch screens and narrow windows, each line shows its picture as a small
        thumb instead. No picture is fetched until the list comes near the window.
      </p>

      <Blueprint slug="peek">The frame beside the pointer, and the strip inside it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="peek" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Peek } from "anwyn/peek";
import "anwyn/peek.css";

<Peek
  label="Work"
  items={[
    {
      id: "harbour",
      title: "Harbour",
      note: "Portree",
      meta: "2025",
      href: "/work/harbour",
      image: { src: "/harbour.jpg", width: 900, height: 1100 },
    },
  ]}
/>`}</Code>

      <h3 className={h3}>Your own link, or something that moves</h3>
      <p className={p}>
        Hand your router&apos;s own link to <C>render</C>. A row can show <C>media</C> instead of an image, in a 4:3
        frame.
      </p>
      <Code>{`<Peek
  render={<Link href="/" />}
  items={[{ id: "film", title: "The crossing", href: "/film", media: <video src="/film.mp4" muted autoPlay loop /> }]}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "items", type: "PeekItem[]", children: "The rows, in order." },
          { name: "label", type: "string", optional: true, children: "The list's name for screen readers." },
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
          { name: "size", type: "string", default: '"18em"', children: "The floating picture's width." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element. Each item takes these.</p>
      <PropsTable
        rows={[
          { name: "id", type: "string", children: "Tells the rows apart." },
          { name: "title", type: "ReactNode", children: "The line's words." },
          { name: "href", type: "string", optional: true, children: "Makes the row a link." },
          {
            name: "onSelect",
            type: "() => void",
            optional: true,
            children: "Called when the row is pressed. Without href the row is a button.",
          },
          {
            name: "image",
            type: "{ src, width, height, alt?, srcSet?, sizes? }",
            optional: true,
            children: "The row's picture.",
          },
          { name: "media", type: "ReactNode", optional: true, children: "Shown instead of image: a video, say." },
          { name: "meta", type: "ReactNode", optional: true, children: "At the end of the row." },
          { name: "note", type: "ReactNode", optional: true, children: "Quieter, by the title." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-peek-color", light: "#171717", dark: "#ededed", children: "Titles and focus ring." },
          { name: "--anwyn-peek-quiet", light: "#666666", dark: "#a1a1a1", children: "Notes, meta and other rows." },
          { name: "--anwyn-peek-line", light: "#171717 at 14%", dark: "#ededed at 16%", children: "The hairlines." },
          { name: "--anwyn-peek-bed", light: "#171717 at 6.5%", dark: "#ededed at 9%", children: "Behind a picture." },
          { name: "--anwyn-peek-paper", light: "#ffffff", dark: "#171717", children: "Under the floating picture." },
          { name: "--anwyn-peek-size", light: "18em", dark: "18em", children: "The floating picture's width." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a plain list of links and buttons. A focused line shows its picture at the line&apos;s end, and Escape
        puts it away. The pictures are decoration to a screen reader, unless an image has <C>alt</C>, which then joins
        the line&apos;s link text. The floating picture never takes the pointer.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The picture appears at the line&apos;s end and changes at once.</p>
      <PhotoCredits
        files={[
          "p1050.jpg",
          "p1018.jpg",
          "p15.jpg",
          "p1043.jpg",
          "p10.jpg",
          "p1015.jpg",
          "p1039.jpg",
          "p29.jpg",
          "p28.jpg",
        ]}
      />
    </DocPage>
  );
}
