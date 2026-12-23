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

  it("leaves browser shortcuts alone and stays in range with no data", () => {
    render(<Chart label="Nights" x="month" data={[]} series={[{ id: "now", name: "This year" }]} />);
    const slider = screen.getByRole("slider", { name: "Nights" });
    assert.equal(fireEvent.keyDown(slider, { key: "ArrowLeft", altKey: true }), true);
    fireEvent.keyDown(slider, { key: "End" });
    assert.equal(slider.getAttribute("aria-valuenow"), "0");
    assert.equal(slider.getAttribute("aria-valuetext"), "");
  });
});
