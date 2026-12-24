import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Combobox, MultiCombobox } from "./index";

const options = ["Map", "Cot", "Dog bed", "Flask"].map((label) => ({
  value: label.toLowerCase(),
  label,
  disabled: label === "Cot",
}));
const input = (): HTMLInputElement => screen.getByRole("combobox", { name: "Kit" });
const rows = (): string[] => screen.queryAllByRole("option", { hidden: true }).map((row) => row.textContent);
const active = (): string | undefined =>
  document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.textContent;
const tags = (): string[] => [...document.querySelectorAll(".anwyn-combobox-tag-words")].map((tag) => tag.textContent);
// The event inside the same act as what follows it: a closing list is gone a few promises later.
const settled = (event: () => void): Promise<void> =>
  act(async () => {
    event();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
const key = (name: string, on: Element = input()): Promise<void> => settled(() => fireEvent.keyDown(on, { key: name }));
const type = (text: string): void => {
  fireEvent.change(input(), { target: { value: text } });
};

describe("Combobox", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("passes props to the root, and leaves nothing behind", async () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Combobox ref={ref} className="c" data-x="1" label="Kit" options={options} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-combobox c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(input().getAttribute("aria-expanded"), "false");
    await key("ArrowDown");
    assert.ok(screen.getByRole("listbox", { name: "Kit", hidden: true }));
    assert.equal(active(), "Map");
    unmount();
    assertClean();
  });

  it("filters, chooses with Enter, and escapes in two steps", async () => {
    const seen: string[] = [];
    render(<Combobox label="Kit" options={options} onValueChange={(value) => seen.push(value)} />);
    act(() => input().focus());
    type("d");
    assert.deepEqual(rows(), ["Dog bed"]);
    assert.equal(active(), "Dog bed");
    await key("Enter");
    assert.deepEqual(seen, ["dog bed"]);
    assert.equal(input().value, "Dog bed");
    assert.equal(screen.queryByRole("listbox", { hidden: true }), null);
    type("fl");
    await key("Escape");
    assert.equal(input().value, "fl");
    await key("Escape");
    assert.equal(input().value, "");
    act(() => input().blur());
    assert.deepEqual(seen, ["dog bed", ""]);
  });

  it("puts the label back when left without choosing", async () => {
    render(<Combobox label="Kit" options={options} defaultValue="map" />);
    act(() => input().focus());
    type("zzz");
    assert.ok(screen.getByText("Nothing found"));
    await settled(() => input().blur());
    assert.equal(input().value, "Map");
  });

  it("adds, removes and walks the tags, in StrictMode", async () => {
    render(
      <StrictMode>
        <MultiCombobox label="Kit" options={options} max={2} />
      </StrictMode>,
    );
    act(() => input().focus());
    await key("ArrowDown");
    await key("Enter");
    await key("ArrowDown");
    assert.equal(active(), "Dog bed");
    await key("Enter");
    assert.deepEqual(tags(), ["Map", "Dog bed"]);
    assert.ok(screen.getByRole("listbox", { hidden: true }));
    const flask = screen.getByRole("option", { name: "Flask", hidden: true });
    assert.equal(flask.getAttribute("aria-disabled"), "true");

    await key("Backspace");
    assert.deepEqual(tags(), ["Map", "Dog bed"]);
    await key("Backspace");
    assert.deepEqual(tags(), ["Map"]);

    await key("Enter");
    await key("ArrowLeft");
    const last = document.activeElement;
    assert.equal(last?.getAttribute("aria-label"), "Remove Dog bed");
    assert.ok(last);
    await key("ArrowLeft", last);
    const first = document.activeElement;
    assert.ok(first);
    await key("Delete", first);
    assert.deepEqual(tags(), ["Dog bed"]);
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Remove Dog bed");
  });

  it("offers to add what isn't there, and searches through you", async () => {
    const made: string[] = [];
    const sought: string[] = [];
    render(
      <Combobox
        label="Kit"
        options={options}
        onSearch={(text) => sought.push(text)}
        onCreate={(text) => made.push(text)}
      />,
    );
    act(() => input().focus());
    type("Kite");
    assert.equal(rows().at(-1), 'Add "Kite"');
    assert.equal(rows().length, 5);
    await settled(() => fireEvent.click(screen.getByRole("option", { name: 'Add "Kite"', hidden: true })));
    assert.deepEqual(made, ["Kite"]);
    assert.deepEqual(sought, ["Kite", ""]);
  });

  it("says how many it found once typing stops", async () => {
    render(<Combobox label="Kit" options={options} />);
    type("a");
    await waitFor(() => assert.ok(screen.getByText("2 results")));
  });

  it("takes part in a form: required, sent and reset", async () => {
    render(
      <form data-testid="form">
        <MultiCombobox label="Kit" name="kit" required options={options} />
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    assert.equal(form.checkValidity(), false);
    act(() => input().focus());
    await key("ArrowDown");
    assert.equal(fireEvent.keyDown(input(), { key: "Enter" }), false);
    assert.equal(form.checkValidity(), true);
    assert.deepEqual(new FormData(form).getAll("kit"), ["map"]);
    act(() => form.reset());
    assert.deepEqual(tags(), []);
  });

  it("does nothing while an IME is composing, and shows a message", () => {
    render(<Combobox label="Kit" options={options} message="Pick one" />);
    fireEvent.keyDown(input(), { key: "ArrowDown", isComposing: true });
    assert.equal(input().getAttribute("aria-expanded"), "false");
    assert.equal(input().getAttribute("aria-invalid"), "true");
  });

  it("tells its form of each choice once, and not of a reset", async () => {
    render(
      <StrictMode>
        <form>
          <MultiCombobox label="Kit" name="kit" options={options} defaultValue={["map"]} />
        </form>
      </StrictMode>,
    );
    const heard = hear();
    type("fla");
    await key("Enter");
    fireEvent.click(screen.getByRole("button", { name: "Remove Map" }));
    act(() => document.querySelector("form")?.reset());
    assert.deepEqual(tags(), ["Map"]);
    assert.deepEqual(heard, ["kit=map,flask", "kit=flask"]);
  });
});
