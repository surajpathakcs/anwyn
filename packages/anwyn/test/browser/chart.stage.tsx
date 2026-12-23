import type { ReactElement } from "react";
import { Chart } from "../../dist/chart.js";

const data = [
  { month: "May", now: 40 },
  { month: "June", now: 62 },
  { month: "July", now: 90 },
];

export function Stage(): ReactElement {
  return <Chart label="Nights sold" x="month" data={data} series={[{ id: "now", name: "This year" }]} />;
}
