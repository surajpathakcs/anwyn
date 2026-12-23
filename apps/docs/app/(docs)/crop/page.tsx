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
import { AvatarDemo, CoverDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "crop") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Crop">
        The photo has weight. Throw it and it glides on, pull it past its edge and it springs back, and when you&apos;re
        done it shrinks into the place it was for.
      </DocHeader>

      <AvatarDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The whole photo stays in sight, under paper outside the frame, so you see what you leave out. The photo always
        covers the frame. Pinch, the slider, a double tap or a wheel bring it closer; the button turns it a quarter.
      </p>

      <Blueprint slug="crop">The photo behind its frame.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="crop" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Crop } from "anwyn/crop";
import "anwyn/crop.css";

<Crop
  src={file}
  alt="Your portrait"
  into={avatar}
  onDone={(blob, area) => upload(blob)}
  onCancel={close}
/>`}</Code>
      <p className={p}>
        <C>area</C> says which part was used, in the photo&apos;s own pixels after the turn. A photo from another site
        needs <C>crossOrigin</C> and that site&apos;s permission, or its pixels can&apos;t be read.
      </p>

      <h3 className={h3}>A cover</h3>
      <Code>{`<Crop src={photo} alt="Room two" ratio={16 / 9} size={1280} onDone={save} />`}</Code>
      <CoverDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "src", type: "string | Blob", children: "The photo." },
          { name: "alt", type: "string", children: "What it shows, for screen readers." },
          { name: "onDone", type: "(result: Blob, area: CropArea) => void", children: "Called with the cut picture." },
          { name: "ratio", type: "number", default: "1", children: "The frame's width by its height." },
          {
            name: "shape",
            type: '"round" | "rect"',
            default: '"round" at ratio 1, else "rect"',
            children: "The frame's shape. The result is a rectangle either way.",
          },
          {
            name: "size",
            type: "number",
            default: "512",
            children: "The result's width, never more than what's in the frame.",
          },
          {
            name: "type",
            type: '"image/jpeg" | "image/webp" | "image/png"',
            default: '"image/jpeg"',
            children: "The result's file type. A jpeg gets a white ground.",
          },
          { name: "quality", type: "number", default: "0.9", children: "For jpeg and webp." },
          { name: "maxZoom", type: "number", default: "4", children: "How close it can go." },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            optional: true,
            children: "For a photo from another site.",
          },
          { name: "onCancel", type: "() => void", optional: true, children: "Shows the Cancel button." },
          {
            name: "into",
            type: "RefObject<HTMLElement | null>",
            optional: true,
            children: "Where a picture of the result flies to.",
          },
          {
            name: "labels",
            type: "{ photo, zoom, times, turn, cancel, done, failed, help }",
            optional: true,
            children: "Words to use instead of the English ones.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-crop-colour", light: "#262421", dark: "#eae7df", children: "Words, slider and button." },
          { name: "--anwyn-crop-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the button." },
          { name: "--anwyn-crop-quiet", light: "#6a665e", dark: "#a19d94", children: "Cancel and the small icons." },
          { name: "--anwyn-crop-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Stage and track." },
          { name: "--anwyn-crop-paper", light: "#fbfaf6", dark: "#1b1a17", children: "Over what is left out." },
          { name: "--anwyn-crop-danger", light: "#a8452f", dark: "#e08a72", children: "The message." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The photo is one tab stop. The arrows move it by 2% of the frame, or 10% with Shift, plus and minus zoom, 0
        resets the zoom and place, and R turns it. The zoom is a real slider that says how many times closer it is. A
        photo that can&apos;t be opened is announced. A plain wheel zooms only while the photo has the focus, so the
        page still scrolls past it. Touch gestures on the stage don&apos;t scroll the page, because there the gesture is
        the point.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>No glide, no spring, turns and double taps happen at once, and the result doesn&apos;t fly.</p>
      <PhotoCredits files={["p1015.jpg", "p1018.jpg", "p29.jpg"]} />
    </DocPage>
  );
}
