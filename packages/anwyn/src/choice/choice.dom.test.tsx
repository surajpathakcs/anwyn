import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Checkbox, RadioCards, Switch } from "./index";

const options = [
  { value: "porridge", label: "Porridge", hint: "With cream" },
  { value: "kipper", label: "Kippers" },
];

describe("choice", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("Switch is named by its label, described by its hint, and gives its ref the input", () => {
    const ref = createRef<HTMLInputElement>();
    const seen: boolean[] = [];
    render(
      <StrictMode>
        <Switch ref={ref} label="Porch light" hint="Till dawn" onChange={(e) => seen.push(e.target.checked)} />
      </StrictMode>,
    );
    const input = screen.getByRole<HTMLInputElement>("switch", { name: "Porch light" });
    assert.ok(ref.current === input);
    assert.equal(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent, "Till dawn");
    fireEvent.click(input);
    assert.deepEqual(seen, [true]);
  });

  it("Checkbox holds the dash until told otherwise", () => {
    const view = render(<Checkbox label="All" indeterminate />);
    const input = screen.getByRole<HTMLInputElement>("checkbox", { name: "All" });
    assert.equal(input.indeterminate, true);
    view.rerender(<Checkbox label="All" />);
    assert.equal(input.indeterminate, false);
  });

  it("RadioCards chooses, and says which", () => {
    const seen: string[] = [];
    render(<RadioCards label="Breakfast" options={options} onValueChange={(v) => seen.push(v)} />);
    assert.ok(screen.getByRole("group", { name: "Breakfast" }));
    fireEvent.click(screen.getByRole("radio", { name: "Kippers" }));
    fireEvent.click(screen.getByRole("radio", { name: "Porridge" }));
    assert.deepEqual(seen, ["kipper", "porridge"]);
  });

  it("RadioCards follows a value kept by the app", () => {
    const view = render(<RadioCards label="Breakfast" options={options} value="porridge" />);
    view.rerender(<RadioCards label="Breakfast" options={options} value="kipper" />);
    assert.equal(screen.getByRole<HTMLInputElement>("radio", { name: "Kippers" }).checked, true);
  });
});
