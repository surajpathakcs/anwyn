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
import { FilmDemo, InlineDemo, TallDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "video") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Video">
        The picture is the player. Press it and it grows into the middle of the screen, already playing. Close it and it
        goes back to its place, showing the frame you stopped at.
      </DocHeader>

      <FilmDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Until someone points at it, a page loads only the picture. Playing starts with the press, not after the
        movement. Close it halfway and it turns round from where it is, and pressed again it carries on from the same
        moment. At its end it goes home by itself.
      </p>
      <p className={p}>
        Move along the timeline to see the frame under the pointer. There are no pictures to prepare for that: it reads
        them from the film. The controls melt away while you watch, and stay while it&apos;s paused.
      </p>

      <Blueprint slug="video">The picture and the player are the same shape in two places.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="video" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Video } from "anwyn/video";
import "anwyn/video.css";

<Video
  src="/film.mp4"
  poster="/film.jpg"
  title="Four landscapes"
  duration={33}
  chapters={[
    { at: 0, title: "The fjord" },
    { at: 8, title: "The road" },
  ]}
  captions={[{ src: "/film.en.vtt", lang: "en", label: "English" }]}
/>`}</Code>

      <h3 className={h3}>In place</h3>
      <p className={p}>For a course or a long page, where the words around it matter too.</p>
      <InlineDemo />
      <Code>{`<Video src="/film.mp4" poster="/film.jpg" title="Lesson 1" opens="inline" />`}</Code>

      <h3 className={h3}>Any shape</h3>
      <TallDemo />
      <Code>{`<Video src="/tall.mp4" poster="/tall.jpg" title="The waterfall" ratio="9 / 16" />`}</Code>

      <h3 className={h3}>Your files</h3>
      <p className={p}>
        The server has to send parts of a file when asked, or no one can jump ahead. Nearly all do. For quick jumps,
        save the film with a full frame every second or so. YouTube and Vimeo play only in frames of their own, so they
        don&apos;t work here.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "src", type: "string | VideoSource[]", children: "A film, or the same film in several formats." },
          { name: "title", type: "string", children: "Its name: shown while it plays, and read out." },
          { name: "poster", type: "string", optional: true, children: "The still picture." },
          {
            name: "duration",
            type: "number",
            optional: true,
            children: "Its length in seconds, to show before anything is loaded.",
          },
          { name: "ratio", type: "string", default: '"16 / 9"', children: "The shape of its place on the page." },
          {
            name: "opens",
            type: '"grow" | "inline"',
            default: '"grow"',
            children: "Opens into the middle of the screen, or plays where it is.",
          },
          {
            name: "chapters",
            type: "{ at, title }[]",
            optional: true,
            children: "Its parts: gaps in the timeline, named as you move along it.",
          },
          {
            name: "captions",
            type: "{ src, lang, label }[]",
            optional: true,
            children: "WebVTT files. Off until they're turned on.",
          },
          {
            name: "previews",
            type: "boolean",
            default: "true",
            children: "Shows the frame under a mouse on the timeline.",
          },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            optional: true,
            children: "Needed for captions from another site.",
          },
          {
            name: "labels",
            type: "Partial<VideoLabels>",
            default: "English",
            children: "What its buttons are called.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
          {
            name: "ref",
            type: "Ref<HTMLVideoElement>",
            optional: true,
            children: "The film itself. It's there from the moment someone points at the picture.",
          },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-video-radius", light: "0.875rem", dark: "0.875rem", children: "Its corners." },
          { name: "--anwyn-video-ground", light: "#dedad1", dark: "#2a2824", children: "Until the picture is there." },
          { name: "--anwyn-video-ring", light: "#262421", dark: "#eae7df", children: "The picture's focus ring." },
          { name: "--anwyn-video-dark", light: "#0d0c0b at 94%", dark: "#0d0c0b at 94%", children: "Over the page." },
          { name: "--anwyn-video-light", light: "#ffffff", dark: "#ffffff", children: "The controls." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The picture is one button that says the film&apos;s name and length. Opened, it&apos;s a modal dialog, and the
        focus returns to the picture. <C>Space</C> or <C>K</C> plays, left and right go 5 seconds, <C>J</C> and <C>L</C>{" "}
        10, up and down change the volume, <C>M</C> mutes, <C>C</C> changes captions, <C>F</C> fills the screen,{" "}
        <C>0</C> to <C>9</C> jump by tenths, and <C>Escape</C> closes. They work only while the player has the focus.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It fades in and out where it would grow.</p>
      <PhotoCredits files={["p1015.jpg", "p1018.jpg", "p1043.jpg", "p29.jpg", "p1039.jpg"]} />
    </DocPage>
  );
}
