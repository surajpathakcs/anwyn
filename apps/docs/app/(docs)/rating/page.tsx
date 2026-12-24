import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { HalfDemo, StayDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "rating") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Rating">
        Slide along the stars and they fill beneath your finger. Let go, and it&apos;s given. Press the one you gave to
        take it back.
      </DocHeader>

      <StayDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The colour runs along the row to wherever you point, and the star you&apos;re on rises a little. Letting go
        gives that many. If you slide back to where you started, nothing has changed.
      </p>
      <p className={p}>
        The stars lie over the browser&apos;s own radios, so it can be used before any script has run, and a form sends
        it as it sends any other choice.
      </p>

      <Blueprint slug="rating">Four of five, on the way from the second.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="rating" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Rating } from "anwyn/rating";
import "anwyn/rating.css";

<Rating
  label="How was your stay?"
  name="stay"
  words={["Poor", "Fair", "Good", "Lovely", "Wonderful"]}
/>`}</Code>

      <h3 className={h3}>Halves, and another mark</h3>
      <p className={p}>
        A <C>mark</C> is an svg of one closed shape. Leave its colours out: it&apos;s drawn once as an outline and once
        filled in.
      </p>
      <Code>{`<Rating label="Breakfast" half defaultValue={3.5} />
<Rating label="The walk" mark={<Leaf />} defaultValue={2} />`}</Code>
      <HalfDemo />

      <h3 className={h3}>Only to look at</h3>
      <p className={p}>
        With <C>readOnly</C> it shows any part of a star, and lies in a line of words. The label isn&apos;t shown: it
        names the picture.
      </p>
      <Code>{`<Rating readOnly label="Harbour House" value={4.3} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "The question, shown above the stars." },
          {
            name: "value",
            type: "number | null",
            optional: true,
            children: "What is given, if you keep track of it yourself. null is none.",
          },
          { name: "defaultValue", type: "number | null", default: "null", children: "What is given to start with." },
          {
            name: "onValueChange",
            type: "(value: number | null) => void",
            optional: true,
            children: "Called with what was given, or null when it was taken back.",
          },
          { name: "max", type: "number", default: "5", children: "How many stars, 1 to 100." },
          { name: "half", type: "boolean", default: "false", children: "Lets half a star be given." },
          { name: "readOnly", type: "boolean", default: "false", children: "Only shows it. A form isn't sent it." },
          {
            name: "words",
            type: "string[]",
            optional: true,
            children: "A word for each star, shown beside them and said.",
          },
          { name: "mark", type: "ReactElement", optional: true, children: "An svg in place of the star." },
          {
            name: "name",
            type: "string",
            optional: true,
            children: "The name a form sends it under. Made up if left out.",
          },
          {
            name: "required",
            type: "boolean",
            default: "false",
            children: "Something must be given before the form is sent.",
          },
          { name: "disabled", type: "boolean", default: "false", children: "Can't be given." },
          {
            name: "labels",
            type: "{ stars?, outOf?, none? }",
            optional: true,
            children: "What screen readers hear, if not the English.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-rating-fill", light: "#b07a2c", dark: "#d9ab62", children: "Stars that are given." },
          { name: "--anwyn-rating-edge", light: "#8c867b", dark: "#7f7a70", children: "The outline of the others." },
          { name: "--anwyn-rating-colour", light: "#262421", dark: "#eae7df", children: "The label and the ring." },
          { name: "--anwyn-rating-quiet", light: "#6a665e", dark: "#a19d94", children: "The words." },
          {
            name: "--anwyn-rating-error",
            light: "#a8452f",
            dark: "#e08a72",
            children: "The outlines when it's wrong.",
          },
          { name: "--anwyn-rating-size", light: "1.75em", dark: "1.75em", children: "A star. 1.25em with readOnly." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a group of radios, named by the label. The arrow keys give, and Delete or Backspace takes it back. Escape
        lets go of a slide. Each star is heard with its word: &ldquo;4 stars, Lovely&rdquo;.
      </p>
      <p className={p}>
        A finger has 44 px to hit for each star, and moving up or down scrolls the page as always. With <C>half</C>,
        each half has 22 px, so sliding is easier than aiming. From right to left the first star is on the right.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The stars fill at once, and none of them rises.</p>
    </DocPage>
  );
}
