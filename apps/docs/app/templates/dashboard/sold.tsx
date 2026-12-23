import { Chart } from "anwyn/chart";
import "anwyn/chart.css";
import { nights } from "./content";
import { Heading } from "./heading";

const soFar = (key: "before" | "now") => nights.slice(0, 5).reduce((sum, month) => sum + month[key], 0);

export function Sold() {
  return (
    <section id="nights" aria-labelledby="nights-title" className="scroll-mt-6">
      <Heading id="nights-title" aside={`${soFar("now")} from January to May, up from ${soFar("before")}`}>
        Nights sold
      </Heading>
      <Chart
        kind="bar"
        label="Nights sold by month of stay, this year and last. June onwards includes advance bookings."
        data={nights}
        x="month"
        series={[
          { id: "before", name: "Last year", colour: "light-dark(#cbc7bc, #4a4741)" },
          { id: "now", name: "This year", colour: "light-dark(#3f6b4f, #8fbf9c)" },
        ]}
        locale="en-GB"
      />
      <p className="mt-2 text-sm text-(--quiet)">From June on, this year counts what is booked so far.</p>
    </section>
  );
}
