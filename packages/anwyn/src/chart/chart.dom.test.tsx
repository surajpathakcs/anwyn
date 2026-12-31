import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Chart } from "./chart";

afterEach(cleanup);

describe("chart", () => {
  it("steps along with the arrow keys and says where it is", () => {
    render(
      <Chart
        label="Nights"
        x="month"
        data={[
          { month: "May", now: 40 },
          { month: "June", now: 62 },
        ]}
        series={[{ id: "now", name: "This year" }]}
      />,
    );
    const slider = screen.getByRole("slider", { name: "Nights" });
    fireEvent.focus(slider);
    assert.equal(slider.getAttribute("aria-valuetext"), "May: This year 40");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    assert.equal(slider.getAttribute("aria-valuetext"), "June: This year 62");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    assert.equal(slider.getAttribute("aria-valuenow"), "1");
  });

  it("marks a lone point, which no line can show", () => {
    const series = [
      { id: "now", name: "This year" },
      { id: "then", name: "Last year" },
    ];
    const data = [{ month: "May", now: 40, then: 30 }];
    const { container, rerender } = render(<Chart label="Nights" x="month" data={data} series={series} />);
    assert.equal(container.querySelectorAll(".anwyn-chart-point").length, 2);
    rerender(<Chart label="Nights" x="month" kind="bar" data={data} series={series} />);
    assert.equal(container.querySelectorAll(".anwyn-chart-point").length, 0);
    rerender(<Chart label="Nights" x="month" data={[...data, ...data]} series={series} />);
    assert.equal(container.querySelectorAll(".anwyn-chart-point").length, 1, "only where the first line stands now");
  });

  it("makes one bar stand out until another is pointed at", () => {
    const data = [1, 2, 3].map((used) => ({ month: String(used), used }));
    const { container } = render(
      <Chart label="Seats" x="month" kind="bar" standout="last" data={data} series={[{ id: "used", name: "Seats" }]} />,
    );
    const dim = () =>
      [...container.querySelectorAll(".anwyn-chart-bars path")].map((bar) => bar.hasAttribute("data-anwyn-dim"));
    assert.deepEqual(dim(), [true, true, false]);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "Home" });
    assert.deepEqual(dim(), [false, true, true]);
  });

  it("leaves browser shortcuts alone and stays in range with no data", () => {
    render(<Chart label="Nights" x="month" data={[]} series={[{ id: "now", name: "This year" }]} />);
    const slider = screen.getByRole("slider", { name: "Nights" });
    assert.equal(fireEvent.keyDown(slider, { key: "ArrowLeft", altKey: true }), true);
    fireEvent.keyDown(slider, { key: "End" });
    assert.equal(slider.getAttribute("aria-valuenow"), "0");
    assert.equal(slider.getAttribute("aria-valuetext"), "");
  });

  it("draws a line over bars, on one scale", () => {
    const { container } = render(
      <Chart
        label="Nights"
        x="m"
        data={[
          { m: "May", a: 4, b: 2, c: 3 },
          { m: "Jun", a: 5, b: 1, c: 9 },
        ]}
        kind="bar"
        series={[
          { id: "c", name: "Target", kind: "line" },
          { id: "a", name: "Direct" },
          { id: "b", name: "Agents" },
        ]}
        stacked
      />,
    );
    const drawn = [...container.querySelectorAll(".anwyn-chart-bars, .anwyn-chart-line")];
    assert.deepEqual(
      drawn.map((el) => el.getAttribute("class")),
      ["anwyn-chart-bars", "anwyn-chart-bars", "anwyn-chart-line"],
    );
    assert.equal(container.querySelectorAll(".anwyn-chart-dot").length, 1);
    // The line's points stand over the middle of the bars.
    const bar = container.querySelector(".anwyn-chart-bars path")?.getAttribute("d") ?? "";
    const middle = (Number(/^M([\d.]+)/.exec(bar)?.[1]) + Number(/ ([\d.]+),[\d.]+V[\d.]+Z$/.exec(bar)?.[1])) / 2;
    const start = Number(/^M([\d.]+)/.exec(drawn[2].getAttribute("d") ?? "")?.[1]);
    assert.ok(Math.abs(middle - start) < 0.1, `${middle} and ${start}`);
  });
});
