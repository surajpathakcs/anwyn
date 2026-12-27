import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { Toggle, ToggleGroup } from "./index";

const options = ["Day", "Week", "Month"].map((label) => ({ value: label.toLowerCase(), label }));
const pressed = (): (string | null)[] =>
  screen.queryAllByRole("button", { pressed: true }).map((button) => button.textContent);

describe("ToggleGroup", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names everything, passes props, handlers and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    let keys = 0;
    const { unmount } = render(
      <StrictMode>
        <ToggleGroup ref={ref} className="c" data-x="1" label="Show" options={options} onKeyDown={() => keys++} />
        <ToggleGroup multiple label="Style" options={[{ value: "b", label: <svg />, name: "Bold" }]} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-toggles c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("radiogroup", { name: "Show" }));
    assert.ok(screen.getByRole("group", { name: "Style" }));
    assert.ok(screen.getByRole("button", { name: "Bold" }));
    fireEvent.keyDown(screen.getByRole("radio", { name: "Day" }), { key: "a" });
    assert.equal(keys, 1);
    unmount();
    assertClean();
  });

  it("one: chooses, follows value, and stays where value says", () => {
    const told: string[] = [];
    const one = (value?: string) => (
      <ToggleGroup label="Show" options={options} value={value} onValueChange={(next) => told.push(next)} />
    );
    const { rerender } = render(one("day"));
    fireEvent.click(screen.getByRole("radio", { name: "Month" }));
    assert.deepEqual(told, ["month"]);
    assert.ok(screen.getByRole<HTMLInputElement>("radio", { name: "Day" }).checked);
    rerender(one("week"));
    assert.ok(screen.getByRole<HTMLInputElement>("radio", { name: "Week" }).checked);
  });

  it("many: keeps the order of the options, tells the form, and goes back on a reset", () => {
    const told: string[][] = [];
    render(
      <form>
        <ToggleGroup
          multiple
          label="Show"
          name="show"
          options={options}
          defaultValue={["week"]}
          onValueChange={(next) => told.push(next)}
        />
      </form>,
    );
    const heard = hear();
    fireEvent.click(screen.getByRole("button", { name: "Month" }));
    fireEvent.click(screen.getByRole("button", { name: "Day" }));
    fireEvent.click(screen.getByRole("button", { name: "Week" }));
    assert.deepEqual(told, [
      ["week", "month"],
      ["day", "week", "month"],
      ["day", "month"],
    ]);
    assert.deepEqual(heard, ["show=week,month", "show=day,week,month", "show=day,month"]);
    act(() => document.querySelector("form")?.reset());
    assert.deepEqual(pressed(), ["Week"]);
  });

  it("many: one whose option is gone is neither sent nor told", () => {
    const told: string[][] = [];
    const group = (list: typeof options) => (
      <form>
        <ToggleGroup
          multiple
          label="Show"
          name="show"
          options={list}
          defaultValue={["day", "week"]}
          onValueChange={(next) => told.push(next)}
        />
      </form>
    );
    const { rerender, container } = render(group(options));
    rerender(group(options.slice(1)));
    const form = container.querySelector("form");
    assert.ok(form);
    assert.deepEqual(new FormData(form).getAll("show"), ["week"]);
    fireEvent.click(screen.getByRole("button", { name: "Month" }));
    assert.deepEqual(told, [["week", "month"]]);
  });

  it("shows its label with a name, and not without, unless told", () => {
    const { container } = render(
      <>
        <ToggleGroup label="Tool" options={options} />
        <ToggleGroup label="Field" name="field" options={options} />
        <ToggleGroup label="Shown" showLabel options={options} />
        <ToggleGroup label="Hidden" name="hidden" showLabel={false} options={options} />
      </>,
    );
    const seen = [...container.querySelectorAll(".anwyn-toggle-title")].map((el) => el.textContent);
    assert.deepEqual(seen, ["Field", "Shown"]);
    for (const name of ["Tool", "Field", "Shown", "Hidden"]) assert.ok(screen.getByRole("radiogroup", { name }));
  });

  it("many: one tab stop, that walks with the arrows", () => {
    render(<ToggleGroup multiple label="Show" options={options} defaultValue={["week"]} />);
    const stops = (): (string | null)[] =>
      screen
        .getAllByRole("button")
        .filter((button) => button.tabIndex === 0)
        .map((button) => button.textContent);
    assert.deepEqual(stops(), ["Week"]);
    act(() => screen.getByRole("button", { name: "Week" }).focus());
    fireEvent.keyDown(screen.getByRole("button", { name: "Week" }), { key: "ArrowRight" });
    assert.equal(document.activeElement?.textContent, "Month");
    assert.deepEqual(stops(), ["Month"]);
    assert.deepEqual(pressed(), ["Week"]);
  });

  it("Toggle: turns on and off, unless the app prevents it or keeps it", () => {
    const told: boolean[] = [];
    render(
      <>
        <Toggle onPressedChange={(on) => told.push(on)}>Own</Toggle>
        <Toggle onClick={(event) => event.preventDefault()}>Prevented</Toggle>
        <Toggle pressed={false}>Kept</Toggle>
      </>,
    );
    for (const button of screen.getAllByRole("button")) fireEvent.click(button);
    assert.deepEqual(pressed(), ["Own"]);
    fireEvent.click(screen.getByRole("button", { name: "Own" }));
    assert.deepEqual(told, [true, false]);
  });
});
