import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { MonthDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "stat") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Stat">
        A figure with its story: what it was, which way it went, and whether that&apos;s good.
      </DocHeader>

      <MonthDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Give it <C>was</C> and it works out the change: a share for a number, points for a percentage, and the plain
        difference when there&apos;s nothing to take a share of. <C>better</C> says which way is good news, because more
        cancellations aren&apos;t. When the figure changes, its digits roll to the new one.
      </p>

      <Blueprint slug="stat">The figure, where it came from, and its course underneath.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="stat" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Stat, StatGroup } from "anwyn/stat";
import "anwyn/stat.css";

<StatGroup>
  <Stat label="Taken this month" value={8960} was={7640} better="up"
    format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
    line={[5200, 6100, 5900, 7640, 8960]} note="From 41 stays" />
  <Stat label="Cancellations" value={2} was={3} better="down" />
</StatGroup>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "ReactNode", children: "What the figure is of." },
          { name: "value", type: "number", children: "The figure. What isn't a number shows a dash." },
          { name: "format", type: "Intl.NumberFormatOptions", optional: true, children: "How it's written." },
          { name: "locale", type: "string", default: '"en-US"', children: "Whose writing of numbers." },
          { name: "was", type: "number", optional: true, children: "What it was before." },
          { name: "better", type: '"up" | "down"', optional: true, children: "Which way is good news." },
          { name: "line", type: "readonly number[]", optional: true, children: "Its course, oldest first." },
          { name: "note", type: "ReactNode", optional: true, children: "A few words under it." },
          {
            name: "labels",
            type: "Partial<StatLabels>",
            optional: true,
            children: "“Up”, “Down”, “No change”, “was”, “points”, “better” and “worse”.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root element. <C>StatGroup</C> puts several on one ground, as many across as fit.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-stat-least", light: "13rem", dark: "13rem", children: "In a group, how narrow one may be." },
          { name: "--anwyn-stat-ground", light: "#fbfaf6", dark: "#232220", children: "The card." },
          { name: "--anwyn-stat-edge", light: "faint", dark: "faint", children: "Its edge, and the group's lines." },
          { name: "--anwyn-stat-colour", light: "#262421", dark: "#eae7df", children: "The figure." },
          { name: "--anwyn-stat-muted", light: "#67635a", dark: "#a7a296", children: "The words around it." },
          { name: "--anwyn-stat-good", light: "#2f5a3f", dark: "#9accab", children: "A change for the better." },
          { name: "--anwyn-stat-bad", light: "#943a25", dark: "#efa48f", children: "A change for the worse." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The way it went is an arrow and a word, never colour alone. Screen readers also hear “better” or “worse”, and
        bad news is ringed for anyone who can&apos;t tell the two colours apart. The line is only a picture: what it
        shows that matters should be in the figures.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The new figure is simply there.</p>
    </DocPage>
  );
}
