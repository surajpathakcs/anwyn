import type { Metadata } from "next";
import Link from "next/link";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ChartDemo, GuestsDemo, MixedDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "chart") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Chart">
        Nights sold at a small guest house on Skye. Run a finger along it, then change the kind and watch the shape
        move.
      </DocHeader>

      <ChartDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        A hairline and a glass label glide to the nearest value, and the numbers roll. When the data or the kind
        changes, the shape moves from where it is. Series are named where their lines end, or above the chart when the
        names would collide.
      </p>

      <Blueprint slug="chart">The label beside the nearest value.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="chart" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Chart } from "anwyn/chart";
import "anwyn/chart.css";

<Chart
  kind="area"
  label="Nights sold by month"
  data={[{ month: "May", now: 86 }, { month: "Jun", now: 104 }]}
  x="month"
  series={[{ id: "now", name: "This year" }]}
/>`}</Code>
      <GuestsDemo />

      <h3 className={h3}>Bars and lines together</h3>
      <p className={p}>
        Give a series a <C>kind</C> of its own. Lines are drawn over the bars, on the same scale. There is no second
        scale at the side: where two lines cross would then depend only on how you set it. For two kinds of number, put
        two charts under each other.
      </p>
      <MixedDemo />
      <Code>{`<Chart
  kind="bar"
  label="Nights sold and nights hoped for"
  data={months}
  x="month"
  series={[
    { id: "hoped", name: "Hoped for", kind: "line" },
    { id: "now", name: "Sold", colour: "var(--anwyn-chart-2)" },
  ]}
/>`}</Code>
      <p className={p}>
        For parts of a whole there is <Link href="/pie">Pie</Link>.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "data",
            type: "Record<string, string | number>[]",
            children: "One row for each place along the bottom.",
          },
          { name: "x", type: "string", children: "The key of a row's name." },
          { name: "series", type: "{ id, name, kind?, colour? }[]", children: "What to draw. Up to four read well." },
          { name: "label", type: "string", children: "What the chart shows, for screen readers." },
          { name: "kind", type: '"line" | "area" | "bar"', default: '"line"', children: "How it's drawn." },
          { name: "stacked", type: "boolean", default: "false", children: "Areas and bars sit on each other." },
          { name: "format", type: "Intl.NumberFormatOptions", optional: true, children: "How numbers are written." },
          { name: "locale", type: "string", default: '"en-US"', children: "Whose way of writing them." },
          { name: "height", type: "number", default: "240", children: "The plot's height at the default size." },
          { name: "yTicks", type: "number", default: "3", children: "Roughly how many gridlines." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root <C>figure</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-chart-1",
            light: "#1d1d1f",
            dark: "#f5f5f7",
            children: "First series: the one that matters.",
          },
          { name: "--anwyn-chart-2", light: "#b4b4b9", dark: "#636368", children: "Second series." },
          { name: "--anwyn-chart-3", light: "#6e6e73", dark: "#98989d", children: "Third series." },
          { name: "--anwyn-chart-4", light: "#d8d8dc", dark: "#48484a", children: "Fourth series." },
          { name: "--anwyn-chart-colour", light: "#1d1d1f", dark: "#f5f5f7", children: "Numbers." },
          { name: "--anwyn-chart-quiet", light: "#6e6e73", dark: "#98989d", children: "Axes and names." },
          { name: "--anwyn-chart-grid", light: "black at 6%", dark: "white at 8%", children: "Grid lines." },
          { name: "--anwyn-chart-glass", light: "white at 80%", dark: "#2c2c2e at 78%", children: "The label." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The numbers are also in a hidden table. The plot takes focus, the arrow keys, Home and End step through it and
        each place is read out, and Escape puts the label away.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Everything is drawn at once and changes at once.</p>
    </DocPage>
  );
}
