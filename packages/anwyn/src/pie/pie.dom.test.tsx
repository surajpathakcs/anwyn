import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Pie } from "./pie";

afterEach(() => {
  cleanup();
  resetStubs();
});
const data = [
  { id: "uk", name: "UK", value: 214 },
  { id: "de", name: "Germany", value: 96 },
  { id: "is", name: "Iceland", value: 1 },
];

describe("Pie", () => {
  it("has every number in a table, and says so when a part is under one percent", () => {
    const view = render(<Pie label="Guests" data={data} />);
    const table = view.getByRole("table", { name: "Guests" });
    assert.deepEqual(
      [...table.querySelectorAll("tr")].map((row) => [...row.children].map((cell) => cell.textContent)),
      [
        ["UK", "214", "69%"],
        ["Germany", "96", "31%"],
        ["Iceland", "1", "<1%"],
      ],
    );
    assert.match(view.container.querySelector(".anwyn-pie-centre")?.textContent ?? "", /311Total/);
  });
  it("shows the part you point at, from the ring or from its row", () => {
    const view = render(<Pie label="Guests" data={data} />);
    const centre = (): string => view.container.querySelector(".anwyn-pie-centre")?.textContent ?? "";
    fireEvent.pointerEnter(view.getByRole("row", { name: /Germany/ }));
    assert.equal(centre(), "31%Germany");
    assert.equal(view.container.querySelectorAll(".anwyn-pie-slice[data-anwyn-dim]").length, 2);
    fireEvent.pointerLeave(view.getByRole("row", { name: /Germany/ }));
    assert.match(centre(), /Total/);
  });
  it("stands with nothing to show", () => {
    for (const kind of ["donut", "pie", "bar"] as const) {
      const view = render(<Pie label="None" kind={kind} data={[]} />);
      view.rerender(<Pie label="None" kind={kind} data={[{ id: "a", name: "A", value: 0 }]} />);
      assert.equal(view.getByRole("row").textContent, "A00%");
      cleanup();
    }
  });
});
