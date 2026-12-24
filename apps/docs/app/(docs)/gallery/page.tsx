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
import { GalleryDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "gallery") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Gallery">
        A wall of photos in their own shapes. Choose a kind, or change to columns, and it rearranges itself. Change your
        mind halfway.
      </DocHeader>

      <GalleryDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Photos that stay travel to their new places and change size without being stretched. Those that leave draw back
        and fade, and new ones follow. In rows, every full row is exactly as wide as the wall. Resizing the window moves
        them at once.
      </p>

      <Blueprint slug="gallery">Two rows of one height each, and where one photo goes next.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="gallery" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Gallery } from "anwyn/gallery";
import "anwyn/gallery.css";

<Gallery
  photos={[
    { id: "road", src: "/road.jpg", alt: "A road under cliffs", width: 1500, height: 1000, tags: ["Hills"] },
    { id: "falls", src: "/falls.jpg", alt: "A waterfall", width: 900, height: 1100, tags: ["Water"] },
  ]}
/>`}</Code>

      <h3 className={h3}>With a lightbox</h3>
      <p className={p}>
        <C>onSelect</C> makes each photo a button. Give our Lightbox the same photos and no thumbnails of its own.
      </p>
      <Code>{`const [open, setOpen] = useState<number | null>(null);

<Gallery photos={photos} onSelect={(_, index) => setOpen(index)} />
<Lightbox photos={photos} open={open} onOpenChange={setOpen}>
  {() => null}
</Lightbox>`}</Code>

      <h3 className={h3}>With next/image</h3>
      <Code>{`<Gallery
  photos={photos}
  renderPhoto={(photo, props) => <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} {...props} />}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "photos",
            type: "{ id, src, alt, width, height, srcSet?, caption?, tags? }[]",
            children: "The photos, in order.",
          },
          { name: "layout", type: '"rows" | "columns"', default: '"rows"', children: "Rows or columns." },
          {
            name: "size",
            type: "number",
            default: "260",
            children: "The row's height or column's width aimed at, px.",
          },
          { name: "gap", type: "number", default: "12", children: "The space between photos, px." },
          { name: "filters", type: "boolean", default: "when there are tags", children: "Whether to show the chips." },
          { name: "tag", type: "string", optional: true, children: 'The chosen kind, if you keep it. "" is all.' },
          { name: "defaultTag", type: "string", default: '""', children: "The kind to start with." },
          { name: "onTagChange", type: "(tag: string) => void", optional: true, children: "Called on choosing." },
          {
            name: "onSelect",
            type: "(photo, index) => void",
            optional: true,
            children: "Makes photos buttons. The index is the place in photos.",
          },
          {
            name: "renderPhoto",
            type: "(photo, { className, style }) => ReactNode",
            optional: true,
            children: "Draws the picture yourself.",
          },
          {
            name: "labels",
            type: "{ all, filter, photos, open }",
            optional: true,
            children: "Words seen or heard.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-gallery-colour", light: "#262421", dark: "#eae7df", children: "The chips' mark." },
          { name: "--anwyn-gallery-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the mark." },
          { name: "--anwyn-gallery-quiet", light: "#6a665e", dark: "#a19d94", children: "Words off it." },
          { name: "--anwyn-gallery-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Behind a photo." },
          { name: "--anwyn-gallery-radius", light: "0.75em", dark: "0.75em", children: "The photos' corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The chips are a radio group: arrows choose, and the number of photos is said afterwards. With <C>onSelect</C>{" "}
        the wall is one tab stop; the arrows go to the neighbouring photo, and Home and End to the first and last.
        Captions show on hover and keyboard focus. On touch without <C>onSelect</C> they sit under each photo, on one
        line.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The wall rearranges at once, and photos don&apos;t grow under the mouse.</p>
      <PhotoCredits
        files={[
          "p1018.jpg",
          "p10.jpg",
          "p15.jpg",
          "p1050.jpg",
          "p28.jpg",
          "p1039.jpg",
          "p1043.jpg",
          "p1015.jpg",
          "p29.jpg",
        ]}
      />
    </DocPage>
  );
}
