import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { setTimeout as nodeSetTimeout } from "node:timers";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, resetStubs } from "../../test/stubs";
import { HoloCard, HoloHand } from "./index";

function hand() {
  return (
    <HoloHand>
      <HoloCard key="a" label="Ember">
        Ember
      </HoloCard>
      <HoloCard key="b" label="Tide">
        Tide
      </HoloCard>
    </HoloHand>
  );
}

const flush = async () => {
  await act(async () => {
    frames.run(3);
    await Promise.resolve();
  });
};

describe("HoloHand", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom's own rendering scheduler calls the global setTimeout when focus moves. With the stubs' wrapper
    // installed there it calls itself forever, so give the global Node's timer back (window.setTimeout stays wrapped).
    globalThis.setTimeout = nodeSetTimeout;
  });
  afterEach(cleanup);

  it("opens a dialog named after the card on Enter and closes it on Escape", async () => {
    render(hand());
    const [slot] = screen.getAllByRole("button");
    slot.focus();
    fireEvent.keyDown(slot, { key: "Enter" });
    const dialog = screen.getByRole("dialog", { name: "Ember" });
    assert.ok(dialog.contains(document.activeElement));
    fireEvent.keyDown(window, { key: "Escape" });
    await flush();
    await flush();
    assert.equal(screen.queryByRole("dialog"), null);
    assert.equal(document.activeElement, slot);
  });

  it("keeps Tab inside the dialog", () => {
    render(hand());
    const [slot] = screen.getAllByRole("button");
    fireEvent.keyDown(slot, { key: "Enter" });
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Tab" });
    assert.ok(dialog.contains(document.activeElement));
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    assert.ok(dialog.contains(document.activeElement));
  });

  it("leaves nothing running when unmounted while closing", () => {
    const { unmount } = render(hand());
    const [slot] = screen.getAllByRole("button");
    fireEvent.keyDown(slot, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Escape" });
    unmount();
    assertClean();
  });
});
