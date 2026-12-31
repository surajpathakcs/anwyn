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
import { FilmDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "embed") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Embed">
        A film from YouTube or Vimeo. Until you press play, none of their player is on the page.
      </DocHeader>

      <FilmDemo />
      <p className={p}>
        The first grows into the middle of the screen, the second plays in its place. Both are open films by the Blender
        Foundation. The pictures are our own photographs, not frames from them.
      </p>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        An ordinary embed loads over a megabyte and sets cookies before anyone has pressed it. This shows a picture and
        a button. The press adds their player: YouTube&apos;s without cookies, Vimeo&apos;s asked not to track.
      </p>
      <p className={p}>
        Close it and the film stops. Press again and it carries on from the same moment. At its end it goes home by
        itself. It learns the time from messages their player sends; if none come, it still plays.
      </p>
      <p className={p}>
        Give it a <C>poster</C> of your own. Without one, a YouTube film&apos;s picture is fetched from YouTube when the
        page loads, and a Vimeo film gets a plain ground.
      </p>

      <Blueprint slug="embed">A picture of yours, until the press.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="embed" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Embed } from "anwyn/embed";
import "anwyn/embed.css";

<Embed src="https://youtu.be/aqz-KE-bpKQ" title="Big Buck Bunny" poster="/bunny.jpg" />
<Embed src="https://vimeo.com/76979871" title="A short film" poster="/film.jpg" opens="inline" />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "src", type: "string", children: "A YouTube or Vimeo address. A time in it is kept." },
          { name: "title", type: "string", children: "Its name: shown over the open film, and read out." },
          { name: "poster", type: "string", optional: true, children: "The still picture." },
          {
            name: "duration",
            type: "number",
            optional: true,
            children: "Its length in seconds, shown on the picture.",
          },
          {
            name: "ratio",
            type: "string",
            default: '"16 / 9"',
            children: "The shape of its place. A YouTube Short is 9 / 16.",
          },
          {
            name: "opens",
            type: '"grow" | "inline"',
            default: '"grow"',
            children: "Opens into the middle of the screen, or plays where it is.",
          },
          { name: "start", type: "number", optional: true, children: "Where to start, in seconds." },
          {
            name: "params",
            type: "Record<string, string>",
            optional: true,
            children: "Passed on to their player.",
          },
          {
            name: "labels",
            type: "Partial<EmbedLabels>",
            default: "English",
            children: "What its buttons are called.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-embed-radius", light: "0.875rem", dark: "0.875rem", children: "Its corners." },
          { name: "--anwyn-embed-ground", light: "#dcdcdc", dark: "#262626", children: "Until the picture is there." },
          { name: "--anwyn-embed-ink", light: "#171717", dark: "#ededed", children: "The plain link's words." },
          { name: "--anwyn-embed-ring", light: "#171717", dark: "#ededed", children: "The picture's focus ring." },
          { name: "--anwyn-embed-dark", light: "#0d0c0b at 94%", dark: "#0d0c0b at 94%", children: "Over the page." },
          { name: "--anwyn-embed-light", light: "#ffffff", dark: "#ffffff", children: "The title and close button." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The picture is one button that says the film&apos;s name and length. Opened, it&apos;s a modal dialog, and the
        focus returns to the picture. <C>Escape</C> closes it, also after a press on their player: the keyboard stays
        with the dialog, which passes on space, K, M, F and the left and right arrows.
      </p>
      <p className={p}>
        Tab goes into their player, to its own buttons. There the keys are theirs, and <C>Escape</C> doesn&apos;t reach
        the page until you Tab out again.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It fades in and out where it would grow.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        Only YouTube and Vimeo addresses are played; anything else becomes a plain link. Without scripts, and in print,
        the picture is a link to the film. With a content security policy, allow frames from{" "}
        <C>www.youtube-nocookie.com</C> and <C>player.vimeo.com</C>.
      </p>
      <PhotoCredits files={["p1018.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
