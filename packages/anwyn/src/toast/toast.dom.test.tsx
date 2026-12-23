import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { toast, Toaster } from "./index";

/** Lets what was started finish. */
const settle = (start: () => void): Promise<void> =>
  act(async () => {
    start();
    await Promise.resolve();
    await Promise.resolve();
  });
const shown = (): string[] =>
  screen
    .queryAllByRole("listitem")
    .map((item) => Array.from(item.querySelectorAll("p"), (p) => p.textContent).join("/"));

describe("Toaster", () => {
  beforeEach(() => {
    resetStubs();
    Element.prototype.getAnimations = () => []; // jsdom has none
    // It hides every popover, and can't show one.
    HTMLElement.prototype.showPopover = function () {
      this.removeAttribute("popover");
    };
    HTMLElement.prototype.hidePopover = () => undefined;
  });
  afterEach(async () => {
    await settle(() => toast.close());
    cleanup();
  });

  it("shows what's said, says it to screen readers, and lets it be closed", async () => {
    const { unmount } = render(<Toaster className="mine" />);
    act(() => void toast("Copied", { text: "The link to Skye" }));
    assert.deepEqual(shown(), ["Copied/The link to Skye"]);
    assert.equal(screen.getByRole("status").textContent, "Copied The link to Skye");
    assert.equal(screen.getByRole("region", { name: "Messages" }).className, "anwyn-toaster mine");
    await settle(() => fireEvent.click(screen.getByRole("button", { name: "Close" })));
    assert.deepEqual(shown(), []);
    unmount();
    assertClean();
  });

  it("does what its button says, once, and closes", async () => {
    render(<Toaster />);
    let undone = 0;
    act(() => void toast("Deleted", { action: { label: "Undo", onPress: () => undone++ } }));
    await settle(() => fireEvent.click(screen.getByRole("button", { name: "Undo" })));
    assert.equal(undone, 1);
    assert.deepEqual(shown(), []);
  });

  it("follows a promise in one message, and hands its result on", async () => {
    render(<Toaster />);
    const steps = { busy: "Saving", done: (n: number) => `Saved ${n}`, failed: "Couldn't save" };
    let result: Promise<number> = Promise.resolve(0);
    act(() => {
      result = toast.follow(new Promise<number>((resolve) => queueMicrotask(() => resolve(3))), steps);
    });
    assert.deepEqual(shown(), ["Saving"]);
    await settle(() => undefined);
    assert.equal(await result, 3);
    assert.deepEqual(shown(), ["Saved 3"]);

    const failing = Promise.reject<number>(new Error("no"));
    await settle(() => void toast.follow(failing, steps).catch(() => undefined));
    assert.deepEqual(shown(), ["Couldn't save", "Saved 3"]);
  });

  it("spreads out under the mouse", () => {
    render(<Toaster />);
    act(() => void toast("One"));
    const region = screen.getByRole("region");
    fireEvent.pointerOver(screen.getByRole("listitem"), { pointerType: "mouse" });
    assert.ok("spread" in region.dataset);
    fireEvent.pointerOver(document.body, { pointerType: "mouse" });
    assert.ok(!("spread" in region.dataset));
  });
});
