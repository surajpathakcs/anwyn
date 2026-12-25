import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TabletDemo, TiltDemo, TogetherDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "frames") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Frames">
        Your page in a phone, a tablet or a browser. Sharp at any size, and alive: scroll the ones below, or press
        something in them.
      </DocHeader>

      <TogetherDemo />

      <Blueprint slug="frames">
        Your page is laid out at the width the device really has, then scaled to the frame, whatever size that is.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Use it to show what you made, on a landing page or in a case study. The metal, the glass and the light on them
        are drawn in CSS, so there&apos;s nothing to fetch and nothing to blur. No maker&apos;s marks on them either.
      </p>
      <p className={p}>
        Put your own components in as <C>children</C>, or give a <C>src</C>: a picture, a video or the address of a
        page. The first picture from the server is already the right one, at any width.
      </p>
      <p className={p}>
        For one in a photographed room, with the light of its screen on the things around it, there is{" "}
        <a href="/scene" className="underline underline-offset-4">
          Scene
        </a>
        .
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="frames" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Browser, Phone, Tablet } from "anwyn/frames";
import "anwyn/frames.css";

<Browser address="theguesthouse.example">
  <HomePage />
</Browser>
<Phone colour="sand" src="/app.png" label="The app's first screen" />`}</Code>

      <h3 className={h3}>At an angle</h3>
      <p className={p}>
        With <C>tilt</C> it&apos;s a solid thing with a side to it, and turns a little towards the mouse. With{" "}
        <C>scroll</C>, the page inside moves on as yours is scrolled.
      </p>
      <TiltDemo />
      <Code>{`<Phone tilt="left" colour="sand" scroll>…</Phone>
<Phone tilt="right" src="/film.mp4" label="A waterfall in the woods" />`}</Code>

      <h3 className={h3}>A tablet</h3>
      <TabletDemo />
      <Code>{`<Tablet src="/view.jpg" label="The view from the Garden Room" />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactNode",
            optional: true,
            children: (
              <>
                Your page. It&apos;s 390 px wide in the phone and 1180 in the tablet. Use container queries in it: media
                queries ask about the window.
              </>
            ),
          },
          {
            name: "src",
            type: "string",
            optional: true,
            children: <>Instead of children: a picture, a video or a page.</>,
          },
          {
            name: "label",
            type: "string",
            optional: true,
            children: <>What it shows, for screen readers. Needed with a src.</>,
          },
          {
            name: "as",
            type: '"picture" | "video" | "page"',
            default: "by its ending",
            children: <>What the src is, when its address doesn&apos;t say.</>,
          },
          {
            name: "colour",
            type: '"graphite" | "silver" | "sand"',
            default: '"graphite"',
            children: <>What it&apos;s made of. The browser&apos;s is silver.</>,
          },
          {
            name: "tilt",
            type: 'boolean | "left" | "right"',
            default: "false",
            children: <>Stands at an angle.</>,
          },
          {
            name: "scroll",
            type: "boolean",
            default: "false",
            children: (
              <>
                What&apos;s inside moves as your page, or what the frame scrolls in, is scrolled. Not with a video or a
                page as src.
              </>
            ),
          },
          {
            name: "status",
            type: '"above" | "over" | false',
            default: '"above"',
            children: <>Phone: the row with the time. None with a src.</>,
          },
          { name: "address", type: "string", optional: true, children: <>Browser: what its address bar says.</> },
          {
            name: "width, height",
            type: "number",
            default: "1280, 780",
            children: <>Browser: the size of the page in it.</>,
          },
          {
            name: "labels",
            type: "Partial<FrameLabels>",
            default: "English",
            children: (
              <>The button over a video: pause, play. And screen, the name of what scrolls when it has no label.</>
            ),
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: <>What it stands on. Its shadow is deeper in the dark.</>,
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>It&apos;s as wide as you make it. A phone is never wider than 19rem unless you say so.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-frames-screen", light: "#fbfaf7", children: <>Behind your page.</> },
          { name: "--anwyn-frames-status", light: "#262421", children: <>The time and the battery.</> },
          { name: "--anwyn-frames-shadow", light: "0.34", dark: "0.75", children: <>How dark its shadow is.</> },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The frame is a picture and says nothing; what&apos;s inside is read as usual. What scrolls can be reached with
        Tab and scrolled with the arrow keys, and with <C>scroll</C>, what a key has focused stays in view. A video
        plays only in view and has a button to pause it. With reduced motion nothing turns, plays or scrolls by itself.
        If a frame only decorates, put <C>inert</C> on it.
      </p>
    </DocPage>
  );
}
