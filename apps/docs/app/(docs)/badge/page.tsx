import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BookingDemo, ChipsDemo, LooksDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "badge") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Badge">
        When it changes, you see it change: the words roll from the old to the new, and the width goes with them. Take
        the booking along.
      </DocHeader>

      <BookingDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The old words leave through the top as the new ones come from below, and whatever stands after them moves over
        smoothly. A count that shrinks rolls the other way. While changes come fast, each new word is simply there, so
        that it can be read; it rolls again once it&apos;s calm.
      </p>
      <p className={p}>
        It sits on the line like any other word. Its padding is drawn but takes no height, so a line with a badge is as
        tall as one without.
      </p>

      <Blueprint slug="badge">From “Held” to “Confirmed”, partway.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="badge" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Badge } from "anwyn/badge";
import "anwyn/badge.css";

<h2>
  The Heather room <Badge tone="good" dot>Confirmed</Badge>
</h2>`}</Code>
      <LooksDemo />

      <h3 className={h3}>Something live, and how many</h3>
      <p className={p}>
        With <C>pulse</C> the dot breathes. <C>count</C> stands after the words or alone, and stops at <C>max</C>.
      </p>
      <Code>{`<Badge tone="info" pulse>Here now</Badge>
<Badge count={notes}>Notes</Badge>
<Badge tone="bad" variant="solid" count={3} />`}</Code>

      <h3 className={h3}>A chip</h3>
      <p className={p}>
        <C>onRemove</C> gives it a button. It folds up first and then calls you, so take it out of your list at once. If
        you keep it, it opens again.
      </p>
      <Code>{`{wishes.map((wish) => (
  <Badge key={wish} onRemove={() => remove(wish)}>{wish}</Badge>
))}`}</Code>
      <ChipsDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", optional: true, children: "What it says." },
          {
            name: "tone",
            type: '"neutral" | "good" | "warn" | "bad" | "info"',
            default: '"neutral"',
            children: "What kind of news it is.",
          },
          { name: "variant", type: '"soft" | "solid" | "outline"', default: '"soft"', children: "How loud it is." },
          { name: "dot", type: "boolean", default: "false", children: "A dot before the words." },
          { name: "pulse", type: "boolean", default: "false", children: "The dot breathes." },
          { name: "count", type: "number", optional: true, children: "A number after the words, or alone." },
          { name: "max", type: "number", default: "99", children: "The most it shows: past it, “99+”." },
          { name: "onRemove", type: "() => void", optional: true, children: "Gives it a button that takes it away." },
          { name: "removeLabel", type: "string", default: '"Remove" and the words', children: "The button's name." },
          {
            name: "announce",
            type: "boolean",
            default: "false",
            children: "Tells screen readers when it changes. For one that matters, not for a whole table.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        Its size is a little less than the text around it; a font size changes all of it. Being inline, it takes a width
        or a margin above only in a flex row, or with a class such as <C>inline-block</C>.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-badge-color", light: "by tone", dark: "by tone", children: "Words and dot; solid ground." },
          { name: "--anwyn-badge-bed", light: "by tone", dark: "by tone", children: "The soft ground." },
          { name: "--anwyn-badge-line", light: "by tone", dark: "by tone", children: "The outline." },
          { name: "--anwyn-badge-ink", light: "#ffffff", dark: "#171717", children: "Words on solid." },
          { name: "--anwyn-badge-max", light: "20em", dark: "20em", children: "The widest its words get, then “…”." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s read as the text it is, so let the words say it and not only the colour. A chip&apos;s button is named
        “Remove” and the words, and Backspace or Delete on it does the same as a press. The focus goes to the next chip,
        or the one before.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Words, width and chips change at once, and a live dot is a still dot in a ring.</p>
    </DocPage>
  );
}
