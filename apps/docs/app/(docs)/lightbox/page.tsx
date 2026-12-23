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
import { GalleryDemo, OwnLayoutDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "lightbox") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Lightbox">
        Press a photo and it grows from where it lies. Swipe to the next, look closer, then pull it away and it goes
        home.
      </DocHeader>

      <GalleryDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The crop opens out into the whole picture as it grows. Close it on a different photo and it returns to that
        one&apos;s place, scrolling there first if need be.
      </p>
      <p className={p}>
        Swipe or drag sideways for the next. Pull up or down to let the page show through. Double tap, pinch, or hold
        Ctrl and scroll to look closer. The buttons fade when you stop moving.
      </p>
      <p className={p}>
        The gallery is laid out in rows of one height from each photo&apos;s size, so nothing moves as pictures load.
      </p>

      <Blueprint slug="lightbox">From a thumbnail to the whole photo.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="lightbox" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Lightbox } from "anwyn/lightbox";
import "anwyn/lightbox.css";

<Lightbox
  photos={[
    { src: "/coast.jpg", full: "/coast-large.jpg", alt: "Sea stacks", width: 900, height: 1100, caption: "May" },
  ]}
/>`}</Code>

      <h3 className={h3}>Your own layout</h3>
      <p className={p}>
        Pass a function and draw each thumbnail yourself. Call <C>open</C> when it&apos;s pressed. The photo grows out
        of the picture inside.
      </p>
      <Code>{`<Lightbox photos={photos}>
  {(photo, index, open) => (
    <button type="button" onClick={open}>
      <img src={photo.src} alt={photo.alt} />
    </button>
  )}
</Lightbox>`}</Code>
      <OwnLayoutDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "photos",
            type: "{ src, alt, width, height, full?, caption? }[]",
            children: (
              <>
                The photos, in order. <C>full</C> is a larger file, loaded when opened.
              </>
            ),
          },
          { name: "columns", type: "number", default: "3", children: "About how many photos go in a row." },
          {
            name: "children",
            type: "(photo, index, open) => ReactNode",
            optional: true,
            children: "Your own layout.",
          },
          {
            name: "open",
            type: "number | null",
            optional: true,
            children: "Which photo is open, if you keep track of it yourself.",
          },
          { name: "defaultOpen", type: "number | null", default: "null", children: "The photo to start open." },
          {
            name: "onOpenChange",
            type: "(open: number | null) => void",
            optional: true,
            children: "Called when a photo is shown, and with null on closing.",
          },
          {
            name: "labels",
            type: "{ viewer?, close?, previous?, next?, count? }",
            optional: true,
            children: "Words for screen readers and the count.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-lightbox-colour", light: "#262421", dark: "#eae7df", children: "Words and icons." },
          { name: "--anwyn-lightbox-quiet", light: "#6a665e", dark: "#a19d94", children: "The count." },
          {
            name: "--anwyn-lightbox-paper",
            light: "#f6f4ef at 97%",
            dark: "#11100e at 97%",
            children: "Over the page.",
          },
          {
            name: "--anwyn-lightbox-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "Behind buttons.",
          },
          { name: "--anwyn-lightbox-gap", light: "0.5em", dark: "0.5em", children: "Between thumbnails." },
          { name: "--anwyn-lightbox-radius", light: "0.625em", dark: "0.625em", children: "Thumbnail corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The viewer is a modal dialog. Left and right arrows change photo, Home and End go to the ends, <C>+</C>,{" "}
        <C>-</C> and <C>0</C> zoom, arrows move a zoomed photo, and Escape closes. The count is read out, and the focus
        returns to the thumbnail of the photo you were on.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The viewer and each photo fade in. Nothing grows or slides on its own.</p>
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
