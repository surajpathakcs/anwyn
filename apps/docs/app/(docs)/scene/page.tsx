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
import { LiveDemo, PageDemo, RoomsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "scene") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Scene">
        Your page on a laptop, in a quiet room. Give it a screenshot, and it wakes, scrolls and lights what is around
        it. Try the same page by day and by night.
      </DocHeader>

      <RoomsDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        By night the screen lights the keys and the desk in the colours of your page, and follows them as it scrolls. By
        day your page comes up through what the glass was reflecting.
      </p>
      <p className={p}>
        It wakes once, when it comes into view. Then it rests at each part of the page and moves on. Change the
        screenshot, and the picture has changed.
      </p>

      <Blueprint slug="scene">Your page laid on four corners of a photo, and the light it gives off.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="scene" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Scene } from "anwyn/scene";
import "anwyn/scene.css";

<Scene room={herbs} shot="/my-site.webp" alt="The home page of my site" />`}</Code>
      <p className={p}>
        Take the shot at the width in <C>width</C>, 1120 pixels unless you say so, and twice as sharp. As WebP, a long
        page stays under 600 KB.
      </p>

      <h3 className={h3}>The rooms</h3>
      <p className={p}>
        The library holds no pictures. Copy <C>public/scenes/herbs</C> or <C>public/scenes/night</C> from the repository
        into your site, with its entry in <C>content/rooms.ts</C>. Both photos were made with an image generator.
      </p>

      <h3 className={h3}>A photo of your own</h3>
      <p className={p}>
        Only three things are needed: the photo, its size, and where the corners of its screen are. The page is then
        laid over the photo. With the screen cut out of it and <C>cut</C>, the page lies behind instead, and the photo
        keeps its own edges.
      </p>
      <Code>{`<Scene
  room={{
    photo: "/desk.jpg",
    size: [1600, 1200],
    // Top left, top right, bottom right, bottom left.
    screen: [[512, 240], [1180, 262], [1140, 690], [498, 640]],
  }}
  shot="/my-site.webp"
  alt="The home page of my site"
/>`}</Code>

      <h3 className={h3}>With the visitor&apos;s own scrolling</h3>
      <p className={p}>
        With <C>scroll=&quot;page&quot;</C> nothing moves by itself. The page on the screen goes down as yours does.
      </p>
      <PageDemo />

      <h3 className={h3}>Something live</h3>
      <p className={p}>
        Put a video on the screen, or anything else, as children. It keeps its buttons and links. Say what colour it
        gives off with <C>light</C>.
      </p>
      <Code>{`<Scene room={herbs} label="The booking app, in use" light="#f3f0e9">
  <video src="/booking.mp4" autoPlay muted loop playsInline />
</Scene>`}</Code>
      <LiveDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "room", type: "SceneRoom", children: "The photo, where its screen is, and its layers." },
          {
            name: "shot",
            type: "string",
            optional: true,
            children: "A picture of the page. Taller than the screen, it scrolls.",
          },
          { name: "alt", type: "string", optional: true, children: "What the shot shows. Needed with it." },
          { name: "children", type: "ReactNode", optional: true, children: "Something live, instead of a shot." },
          {
            name: "label",
            type: "string",
            optional: true,
            children: "Names the scene for screen readers. Needed with children.",
          },
          {
            name: "width",
            type: "number",
            default: "1120",
            children: "How wide the screen is in the page's own CSS pixels.",
          },
          {
            name: "scroll",
            type: '"auto" | "page" | "none"',
            default: '"auto"',
            children: "By itself, with the visitor's own scrolling, or not at all.",
          },
          {
            name: "stops",
            type: "number[]",
            optional: true,
            children: "Where it rests, in the page's CSS pixels from its top. Without them, one screen at a time.",
          },
          {
            name: "light",
            type: "string",
            optional: true,
            children: "The colour the screen gives off. Without it, the average of what the shot shows.",
          },
          { name: "awake", type: "boolean", optional: true, children: "Whether it's on, if you keep track yourself." },
          {
            name: "defaultAwake",
            type: "boolean",
            optional: true,
            children: "Whether it starts on. Without it, it wakes when it comes into view.",
          },
          {
            name: "onAwakeChange",
            type: "(awake: boolean) => void",
            optional: true,
            children: "Called when it wakes by itself.",
          },
          {
            name: "loading",
            type: '"lazy" | "eager"',
            default: '"lazy"',
            children: 'When its pictures are fetched. Use "eager" at the top of a page.',
          },
          {
            name: "crossOrigin",
            type: '"anonymous" | "use-credentials"',
            optional: true,
            children: "For a shot on another site, so its colours can be read.",
          },
          {
            name: "labels",
            type: "{ pause, play }",
            optional: true,
            children: "The words on its button.",
          },
        ]}
      />
      <p className={p}>All other props go to the outer div, and so do className, style and ref.</p>

      <h3 className={h3}>SceneRoom</h3>
      <PropsTable
        rows={[
          { name: "photo", type: "string", children: "The photo." },
          { name: "size", type: "[width, height]", children: "The pixels the corners are given in." },
          {
            name: "screen",
            type: "[point, point, point, point]",
            children: "The screen's corners, clockwise from the top left.",
          },
          { name: "ratio", type: "number", default: "1.6", children: "How wide the real screen is for its height." },
          { name: "cut", type: "boolean", default: "false", children: "The photo's screen is transparent." },
          { name: "dim", type: "string", optional: true, children: "The photo's shape in black, to darken the room." },
          {
            name: "glow",
            type: "[red, green, blue]",
            optional: true,
            children: "Three pictures of what the screen lights.",
          },
          { name: "mirror", type: "string", optional: true, children: "What the glass reflects." },
          {
            name: "brightness",
            type: "[asleep, awake]",
            default: "[1, 1]",
            children: "How bright the room is, 0 to 1. Needs dim.",
          },
          { name: "power", type: "number", default: "1", children: "How bright the screen gets, 0 to 1." },
          {
            name: "reflection",
            type: "[asleep, awake]",
            default: "[0.3, 0.06]",
            children: "How much of mirror shows, 0 to 1.",
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        A photo looks the same in light and dark, and so does the scene. Its height follows its width.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-scene-off", light: "#060607", dark: "#060607", children: "The screen when it's off." },
          { name: "--anwyn-scene-backlight", light: "#1b1d20", dark: "#1b1d20", children: "Its first light." },
          { name: "--anwyn-scene-sheen", light: "0.055", dark: "0.055", children: "How much the glass shines." },
          { name: "--anwyn-scene-button", light: "#141415 at 72%", dark: "#141415 at 72%", children: "The button." },
          { name: "--anwyn-scene-button-ink", light: "#fbfaf6", dark: "#fbfaf6", children: "Its mark." },
          { name: "--anwyn-scene-ring", light: "#fbfaf6", dark: "#fbfaf6", children: "Focus ring." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Screen readers get your alt text, and nothing about the room. A page that moves by itself has a button to stop
        it, shown when you point at the scene, reach it with Tab, or use a touch screen. Words in a screenshot
        can&apos;t be read by everyone, so say what matters beside it too.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The screen is on, at the top of your page, with its light in the room. Nothing moves.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        A shot from another site needs CORS and <C>crossOrigin=&quot;anonymous&quot;</C> before its colours can be read.
        Without them the light is a soft white. The two rooms are 1280 pixels wide, so keep them to about half a page on
        a sharp screen.
      </p>
      <PhotoCredits files={["p1018.jpg", "p1050.jpg", "p10.jpg", "p1043.jpg", "p29.jpg"]} />
      <p className="mt-2 text-sm leading-6 text-muted">The rooms are generated images.</p>
    </DocPage>
  );
}
