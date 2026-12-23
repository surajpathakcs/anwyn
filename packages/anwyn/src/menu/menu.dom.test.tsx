import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Menu } from "./index";

const chosen: string[] = [];
const press = (name: string): Promise<void> =>
  act(async () => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: name });
    await Promise.resolve();
  });
const focused = (): string | null | undefined => document.activeElement?.textContent;

describe("Menu", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom hides a popover and has no way to show it, and nothing hidden takes the focus.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.removeAttribute("popover");
    };
    HTMLElement.prototype.hidePopover = () => undefined;
  });
  afterEach(async () => {
    cleanup();
    // jsdom answers a change of focus with a timer of its own.
    await new Promise((done) => setTimeout(done, 20));
    assertClean();
  });

  it("opens on the first row, walks into a submenu and back, and returns the focus", async () => {
    render(
      <Menu
        label="Photo"
        trigger={<button type="button">More</button>}
        items={[
          { id: "r", label: "Rename", onSelect: () => chosen.push("rename") },
          { id: "m", label: "Move to", items: [{ id: "s", label: "Skye", onSelect: () => chosen.push("skye") }] },
        ]}
      />,
    );
    const button = screen.getByRole("button", { name: "More" });
    fireEvent.click(button);
    assert.equal(focused(), "Rename");
    await press("ArrowDown");
    await press("ArrowRight");
    assert.equal(focused(), "Skye");
    await press("Escape");
    assert.equal(focused(), "Move to");
    await press("ArrowRight");
    await press("Enter");
    assert.deepEqual(chosen, ["skye"]);
    assert.ok(document.activeElement === button);
    assert.equal(button.getAttribute("aria-expanded"), "false");
  });

  it("keeps the focus when its trigger or a resize closes it", () => {
    render(<Menu label="Photo" trigger={<button type="button">More</button>} items={[{ id: "r", label: "Rename" }]} />);
    const button = screen.getByRole("button", { name: "More" });
    fireEvent.click(button);
    fireEvent.click(button);
    assert.ok(document.activeElement === button);
    fireEvent.click(button);
    act(() => void window.dispatchEvent(new window.Event("resize")));
    assert.ok(document.activeElement === button);
    assert.equal(button.getAttribute("aria-expanded"), "false");
  });

  it("drops a blinking choice when it unmounts", async () => {
    setMedia("(prefers-reduced-motion: reduce)", false);
    let runs = 0;
    const view = render(
      <Menu
        label="Photo"
        trigger={<button type="button">More</button>}
        items={[{ id: "r", label: "Rename", onSelect: () => runs++ }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    view.unmount();
    await new Promise((done) => setTimeout(done, 200));
    assert.equal(runs, 0);
  });
});
