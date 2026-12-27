import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Select } from "./index";

const options = ["Loft", "Stable", "Garden", "Seaward"].map((label) => ({
  value: label.toLowerCase(),
  label,
  disabled: label === "Stable",
}));
const button = (): HTMLElement => screen.getByRole("combobox", { name: "Room" });
const active = (): string | null | undefined =>
  document.getElementById(button().getAttribute("aria-activedescendant") ?? "")?.textContent;
const key = (name: string): Promise<void> =>
  act(async () => {
    fireEvent.keyDown(button(), { key: name });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });

describe("Select", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("shows its label when asked, tied to the button", () => {
    render(<Select showLabel label="Room" options={options} />);
    const label = screen.getByText("Room");
    assert.equal(label.tagName, "LABEL");
    assert.equal(label.getAttribute("for"), button().id);
    cleanup();
    render(<Select showLabel id="mine" label="Room" options={options} />);
    assert.equal(button().id, "mine");
    assert.equal(screen.getByText("Room").getAttribute("for"), "mine");
    cleanup();
    render(<Select label="Room" options={options} />);
    assert.equal(screen.queryByText("Room"), null);
  });

  it("passes props, className and ref to the button, and leaves nothing behind", async () => {
    const ref = createRef<HTMLButtonElement>();
    const { unmount } = render(
      <StrictMode>
        <Select ref={ref} className="c" data-x="1" label="Room" options={options} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-select c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(button().textContent, "Choose");
    await key("Enter");
    assert.ok(screen.getByRole("listbox", { name: "Room", hidden: true }));
    unmount();
    assertClean();
  });

  it("opens on the chosen row, steps over disabled ones, and chooses", async () => {
    const seen: string[] = [];
    render(<Select label="Room" options={options} defaultValue="loft" onValueChange={(value) => seen.push(value)} />);
    await key("ArrowDown");
    assert.equal(active(), "Loft");
    await key("ArrowDown");
    assert.equal(active(), "Garden");
    await key("Enter");
    assert.deepEqual(seen, ["garden"]);
    assert.equal(button().textContent, "Garden");
    assert.equal(screen.queryByRole("listbox", { hidden: true }), null);
    await key(" ");
    await key("End");
    await key("Escape");
    assert.deepEqual(seen, ["garden"]);
  });

  it("chooses by typing while closed, and stays where value says", async () => {
    const seen: string[] = [];
    render(<Select label="Room" options={options} value="loft" onValueChange={(value) => seen.push(value)} />);
    await key("s");
    assert.deepEqual(seen, ["seaward"]);
    assert.equal(button().textContent, "Loft");
  });

  it("takes part in a form: required, sent and reset", async () => {
    render(
      <form data-testid="form">
        <Select label="Room" name="room" required options={options} />
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    act(() => {
      assert.equal(form.checkValidity(), false);
    });
    assert.equal(button().getAttribute("aria-invalid"), "true");
    assert.equal(document.activeElement, button());
    await key("g");
    assert.equal(button().getAttribute("aria-invalid"), null);
    assert.equal(form.checkValidity(), true);
    assert.equal(new FormData(form).get("room"), "garden");
    act(() => form.reset());
    assert.equal(button().textContent, "Choose");
  });

  it("tells its form of a choice once, and not of a reset or of what the app sets", async () => {
    const view = (value?: string) => (
      <StrictMode>
        <form>
          <Select label="Room" name="room" options={options} value={value} />
        </form>
      </StrictMode>
    );
    render(view());
    const heard = hear();
    await key("g");
    assert.deepEqual(heard, ["room=garden"]);
    act(() => document.querySelector("form")?.reset());
    assert.equal(button().textContent, "Choose");
    cleanup();

    const { rerender } = render(view("loft"));
    const quiet = hear();
    rerender(view("loft"));
    rerender(view("garden"));
    await key("s"); // the app doesn't take it
    assert.deepEqual([...heard, ...quiet], ["room=garden"]);
  });

  it("keeps a caller's own aria-invalid", () => {
    render(<Select label="Room" options={options} aria-invalid="true" />);
    assert.equal(button().getAttribute("aria-invalid"), "true");
  });
});
