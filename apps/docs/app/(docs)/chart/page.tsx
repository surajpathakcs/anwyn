import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ChartDemo, GuestsDemo } from "./demo";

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

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "data",
            type: "Record<string, string | number>[]",
            children: "One row for each place along the bottom.",
          },
          { name: "x", type: "string", children: "The key of a row's name." },
          { name: "series", type: "{ id, name, colour? }[]", children: "What to draw. Up to four read well." },
          { name: "label", type: "string", children: "What the chart shows, for screen readers." },
          { name: "kind", type: '"line" | "area" | "bar"', default: '"line"', children: "How it's drawn." },
          { name: "stacked", type: "boolean", default: "false", children: "Areas and bars sit on each other." },
          { name: "format", type: "Intl.NumberFormatOptions", optional: true, children: "How numbers are written." },
          { name: "locale", type: "string", default: '"en-US"', children: "Whose way of writing them." },
          { name: "height", type: "number", default: "240", children: "The plot's height at the default size." },
          { name: "yTicks", type: "number", default: "4", children: "Roughly how many gridlines." },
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
            light: "#f2590d",
            dark: "#ff7a33",
            children: "First series: the one that matters.",
          },
          { name: "--anwyn-chart-2", light: "#8f8c86", dark: "#85827c", children: "Second series." },
          { name: "--anwyn-chart-3", light: "#1c1c1e", dark: "#f4f2ec", children: "Third series." },
          { name: "--anwyn-chart-4", light: "#f0a883", dark: "#a4532a", children: "Fourth series." },
          { name: "--anwyn-chart-colour", light: "#1c1c1e", dark: "#f4f2ec", children: "Numbers." },
          { name: "--anwyn-chart-quiet", light: "#6e6b66", dark: "#a19e98", children: "Axes and names." },
          { name: "--anwyn-chart-grid", light: "black at 7%", dark: "white at 8%", children: "Grid lines." },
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
