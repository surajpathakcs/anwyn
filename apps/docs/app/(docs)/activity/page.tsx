import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ActivityDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "activity") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Activity">
        A year of days in small squares: walks, commits, words written. Move over a day, or slide a finger along.
      </DocHeader>

      <ActivityDemo />

      <Blueprint slug="activity">Weeks come in from the start, and one label goes from day to day.</Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The first time it is seen the year comes in week by week, then nothing moves. Touch a day and a label says what
        it holds, the day takes a ring, and its month and weekday darken.
      </p>
      <p className={p}>
        Where the year is wider than its place it scrolls sideways, starting at the latest day. Under 30em it shows the
        last whole months that fit, with buttons to go back.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="activity" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Activity } from "anwyn/activity";
import "anwyn/activity.css";

<Activity
  label="Walks in 2026"
  days={[{ date: "2026-12-23", count: 2 }]}
  describe={({ date, count }) => \`\${count} walks on \${date}\`}
/>`}</Code>
      <p className={p}>Shades from counts of your choosing, and each day a link.</p>
      <Code>{`<Activity label="Words" days={days} steps={[1, 250, 750, 1500]} href={({ date }) => \`/journal/\${date}\`} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "days", type: "{ date: string; count: number }[]", children: 'Dates as "2026-12-24".' },
          { name: "label", type: "string", children: "What is counted." },
          { name: "from", type: "string", default: "a year before to", children: "The first day shown." },
          { name: "to", type: "string", default: "the last day given", children: "The last day shown." },
          { name: "describe", type: "(day) => string", default: "count and date", children: "A day in words." },
          {
            name: "steps",
            type: "[number, number, number, number]",
            default: "by quarters",
            children: "The count from which each shade starts.",
          },
          { name: "weekStart", type: "number", default: "from the locale", children: "0 is Sunday." },
          { name: "locale", type: "string", default: "the page's lang", children: "How dates are written." },
          { name: "href", type: "(day) => string", optional: true, children: "Makes each day a link." },
          { name: "onSelect", type: "(day) => void", optional: true, children: "Makes each day a button." },
          {
            name: "summary",
            type: "boolean",
            default: "true",
            children: "The total, longest run and best day beneath.",
          },
          { name: "labels", type: "Partial<ActivityLabels>", optional: true, children: "Your own words." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element. A range is at most ten years.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>Everything is in em, so the font size scales it.</p>
      <VarsTable
        rows={[
          { name: "--anwyn-activity-colour", light: "#262421", dark: "#eae7df", children: "Words, ring and label." },
          { name: "--anwyn-activity-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the label." },
          { name: "--anwyn-activity-quiet", light: "#6a665e", dark: "#a19d94", children: "Names and summary." },
          {
            name: "--anwyn-activity-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "An empty day.",
          },
          { name: "--anwyn-activity-shade-1", light: "#cfd8c8", dark: "#2b3a2f", children: "The first shade." },
          { name: "--anwyn-activity-shade-2", light: "#a3b79c", dark: "#3f5a46", children: "The second." },
          { name: "--anwyn-activity-shade-3", light: "#6f8f6e", dark: "#5f8568", children: "The third." },
          { name: "--anwyn-activity-shade-4", light: "#3f6b4f", dark: "#8fbf9c", children: "The fourth." },
        ]}
      />
      <p className={p}>
        The root has <C>data-anwyn-state</C>: <C>waiting</C>, <C>tide</C>, <C>ready</C> or <C>still</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The total, longest run and best day are read first. The days are a grid with one tab stop: Up and Down move by a
        day, Left and Right by a week, Home and End to the ends of the week, Page Up and Page Down by a month, with
        Shift by a year. Escape puts the label away. Without <C>href</C> or <C>onSelect</C> the days are not buttons,
        and can still be read. The squares are smaller than a fingertip, so a finger can slide along them; where the
        year scrolls sideways, a swipe scrolls and a tap reads.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The year is simply there, and the label moves without gliding.</p>
    </DocPage>
  );
}
