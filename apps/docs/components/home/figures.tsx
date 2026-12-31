import type { ReactNode } from "react";
import { Chart, type ChartProps } from "anwyn/chart";
import "anwyn/chart.css";

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const revenue = [6200, 6900, 6700, 7800, 8600, 9497].map((amount, i) => ({ month: months[i], amount }));

/** The figure, and in the room under it its chart, or what stands in for that. */
export function Figure({ amount, children }: { amount: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <p className="text-sm text-muted">Revenue in December</p>
      <p className="mt-1 text-3xl font-medium tracking-[-0.03em] tabular-nums">{amount}</p>
      <div className="grid flex-1 content-center">{children}</div>
    </div>
  );
}

/** In the page's own theme, or always in one. */
export const Figures = ({ theme }: { theme?: ChartProps["theme"] }) => (
  <Figure amount="£9,497">
    <Chart
      theme={theme}
      kind="bar"
      standout="last"
      label="Revenue by month"
      data={revenue}
      x="month"
      height={150}
      locale="en-GB"
      series={[{ id: "amount", name: "Revenue" }]}
    />
  </Figure>
);
