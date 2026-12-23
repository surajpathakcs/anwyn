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
import { ListDemo, SkeletonDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "skeleton") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Skeleton">
        Wrap your own component. While it waits, its words and pictures are quiet bars in their exact places. When they
        come, each bar becomes the thing it stood for.
      </DocHeader>

      <SkeletonDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        There is no second, grey version to draw and keep in step. It lays out your real component, finds every line of
        text, every picture and every button in it, and draws a bar over each. Change the card and its skeleton has
        changed too.
      </p>
      <p className={p}>
        One faint light passes over all the bars together. When the content comes it settles in from the top down, and
        if it&apos;s taller than its example, the page below glides to make room.
      </p>

      <Blueprint slug="skeleton">The same card, waiting and here.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="skeleton" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Skeleton } from "anwyn/skeleton";
import "anwyn/skeleton.css";

<Skeleton loading={!guest} label="Loading guest">
  <GuestCard guest={guest ?? example} />
</Skeleton>`}</Code>
      <p className={p}>
        <C>example</C> is made-up content of about the right length. Nobody can read it, on screen or with a screen
        reader; only its shape is used.
      </p>

      <h3 className={h3}>A list</h3>
      <p className={p}>One around the whole list is enough. Give it as many example rows as you expect.</p>
      <ListDemo />

      <h3 className={h3}>When it&apos;s usually quick</h3>
      <p className={p}>
        Bars that flash by are worse than none. With a <C>delay</C>, the place is kept but nothing is drawn until then.
      </p>
      <Code>{`<Skeleton loading={!guest} delay={200}>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "loading", type: "boolean", children: "True while the real thing is on its way." },
          { name: "children", type: "ReactNode", children: "Your component, with example content while it loads." },
          { name: "label", type: "string", default: '"Loading"', children: "What a screen reader hears meanwhile." },
          { name: "delay", type: "number", default: "0", children: "Milliseconds before any bars are shown." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-skeleton-bar", light: "#262421 at 9%", dark: "#eae7df at 12%", children: "The bars." },
          { name: "--anwyn-skeleton-light", light: "white at 50%", dark: "white at 7%", children: "What passes over." },
        ]}
      />
      <p className={p}>
        Bars take the size of your type and the corners of your pictures and buttons. Backgrounds and borders of your
        own stay as they are.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        While it loads, the content can&apos;t be reached or read, and the label is announced politely. If the focus was
        inside when it began to load again, it&apos;s put back afterwards.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The bars lie still, with no light, and the content takes their place at once.</p>
      <PhotoCredits files={["p1050.jpg", "p29.jpg", "p1043.jpg", "p1018.jpg", "p1039.jpg"]} />
    </DocPage>
  );
}
