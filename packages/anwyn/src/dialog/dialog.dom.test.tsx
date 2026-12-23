import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Dialog, type DialogProps } from "./index";

function Leave(props: Partial<DialogProps>): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Leave
      </button>
      <Dialog title="Leave Skye?" text="It's saved." {...props} open={open} onClose={() => setOpen(false)}>
        <input aria-label="Why" />
      </Dialog>
    </>
  );
}

/** Lets what was started finish. */
const settle = (start: () => void): Promise<void> =>
  act(async () => {
    start();
    await Promise.resolve();
  });
const openIt = (): HTMLElement => {
  fireEvent.click(screen.getByRole("button", { name: "Leave" }));
  return screen.getByRole("dialog", { name: "Leave Skye?" });
};
const gone = (): boolean => screen.queryByRole("dialog") === null;

describe("Dialog", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has neither of these.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("is named and described, passes props on, and keeps the page still while it's open", async () => {
    const ref = createRef<HTMLDialogElement>();
    const { unmount } = render(<Leave ref={ref} className="mine" id="leave" />);
    assert.ok(gone());
    const dialog = openIt();
    assert.equal(ref.current, dialog);
    assert.equal(dialog.className, "anwyn-dialog mine");
    assert.equal(dialog.id, "leave");
    assert.equal(document.getElementById(dialog.getAttribute("aria-describedby") ?? "")?.textContent, "It's saved.");
    assert.equal(document.documentElement.style.overflow, "hidden");
    await settle(() => fireEvent.click(screen.getByRole("button", { name: "Close" })));
    assert.ok(gone());
    assert.equal(document.documentElement.style.overflow, "");
    openIt();
    unmount();
    assert.equal(document.documentElement.style.overflow, "");
    assertClean();
  });

  it("closes by escape without letting the browser cut it short", async () => {
    render(<Leave />);
    const dialog = openIt();
    const cancel = new window.Event("cancel", { cancelable: true });
    await settle(() => fireEvent(dialog, cancel));
    assert.ok(cancel.defaultPrevented);
    assert.ok(gone());
  });

  it("closes by a press outside, but not by one that began inside", async () => {
    render(<Leave />);
    const dialog = openIt();
    fireEvent.pointerDown(screen.getByRole("textbox"));
    await settle(() => fireEvent.click(dialog));
    assert.ok(!gone());
    fireEvent.pointerDown(dialog);
    await settle(() => fireEvent.click(dialog));
    assert.ok(gone());
  });

  it("follows when the browser closes it by itself", async () => {
    render(<Leave />);
    const dialog = openIt();
    await settle(() => fireEvent(dialog, new window.Event("close")));
    assert.ok(gone());
    assert.ok(openIt()); // and it can open again
  });

  it("becomes a drawer on a narrow screen", () => {
    setMedia("(max-width: 40rem)", true);
    render(<Leave />);
    assert.equal(openIt().dataset.side, "bottom");
  });
});
