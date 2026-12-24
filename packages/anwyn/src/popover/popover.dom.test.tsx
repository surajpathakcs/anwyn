import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, intersect, resetStubs } from "../../test/stubs";
import { Popover } from "./index";

const button = (name: string): HTMLElement => screen.getByRole("button", { name });
const press = (key: string): void => {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
};
const isFocused = (el: HTMLElement): void => assert.ok(document.activeElement === el);
const closes = (name: string): Promise<void> => waitFor(() => assert.ok(screen.queryByText(name) === null));

describe("Popover", () => {
  beforeEach(() => {
    resetStubs();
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

  it("gives the button its ARIA and the panel everything else", () => {
    const ref = createRef<HTMLDivElement>();
    const own = createRef<HTMLButtonElement>();
    render(
      <Popover content={<p>£88</p>} ref={ref} className="mine" style={{ color: "red" }} data-x="1">
        <button ref={own}>Rates</button>
      </Popover>,
    );
    const opener = button("Rates");
    assert.ok(own.current === opener);
    assert.equal(opener.getAttribute("type"), "button");
    assert.equal(opener.getAttribute("aria-haspopup"), "dialog");
    assert.equal(opener.getAttribute("aria-expanded"), "false");
    fireEvent.click(opener);
    const panel = screen.getByRole("dialog", { name: "Rates" });
    assert.ok(ref.current === panel);
    assert.equal(panel.className, "anwyn-popover mine");
    assert.equal(panel.style.color, "red");
    assert.equal(panel.dataset.x, "1");
    assert.equal(opener.getAttribute("aria-expanded"), "true");
    assert.equal(opener.getAttribute("aria-controls"), panel.id);
    isFocused(panel); // nothing inside can take it
  });

  it("takes the focus in, and Escape gives it back", async () => {
    const heard: boolean[] = [];
    render(
      <Popover label="Rates" onOpenChange={(open) => heard.push(open)} content={<button>Book</button>}>
        <button>Rates</button>
      </Popover>,
    );
    fireEvent.click(button("Rates"));
    isFocused(button("Book"));
    press("Escape");
    isFocused(button("Rates"));
    await closes("Book");
    assert.deepEqual(heard, [true, false]);
  });

  it("leaves a text field alone when a finger opened it", () => {
    render(
      <Popover label="Note" content={<input aria-label="Words" />}>
        <button>Note</button>
      </Popover>,
    );
    const tap = new window.MouseEvent("click", { bubbles: true, cancelable: true });
    Object.defineProperty(tap, "pointerType", { value: "touch" });
    fireEvent(button("Note"), tap);
    isFocused(screen.getByRole("dialog"));
  });

  it("lets Escape close the innermost, and closes the inner with the outer", async () => {
    render(
      <Popover
        label="Outer"
        content={
          <Popover label="Inner" content={<button>Deep</button>}>
            <button>More</button>
          </Popover>
        }
      >
        <button>Rates</button>
      </Popover>,
    );
    fireEvent.click(button("Rates"));
    fireEvent.click(button("More"));
    isFocused(button("Deep"));
    press("Escape");
    await closes("Deep");
    isFocused(button("More"));
    fireEvent.click(button("More"));
    fireEvent.click(button("Rates"));
    await closes("Deep");
    await closes("More");
  });

  it("closes from inside, by a press outside and when its button leaves the view", async () => {
    render(
      <>
        <Popover label="Rates" content={(close) => <button onClick={close}>Done</button>}>
          <button>Rates</button>
        </Popover>
        <button>After</button>
      </>,
    );
    fireEvent.click(button("Rates"));
    fireEvent.click(button("Done"));
    await closes("Done");
    isFocused(button("Rates"));

    fireEvent.click(button("Rates"));
    fireEvent.pointerDown(button("Done"));
    assert.equal(button("Rates").getAttribute("aria-expanded"), "true");
    fireEvent.pointerDown(button("After"));
    await closes("Done");

    fireEvent.click(button("Rates"));
    act(() => intersect(button("Rates"), false)); // never seen yet
    assert.equal(button("Rates").getAttribute("aria-expanded"), "true");
    act(() => intersect(button("Rates"), true));
    act(() => intersect(button("Rates"), false));
    await closes("Done");
  });

  it("closes when Tab goes past its last stop", async () => {
    render(
      <Popover
        label="Rates"
        content={
          <>
            <button>One</button>
            <button>Two</button>
            <button disabled>Three</button>
          </>
        }
      >
        <button>Rates</button>
      </Popover>,
    );
    fireEvent.click(button("Rates"));
    press("Tab");
    assert.equal(button("Rates").getAttribute("aria-expanded"), "true");
    button("Two").focus();
    press("Tab");
    await closes("Two");
  });

  it("stays as the app says", () => {
    const heard: boolean[] = [];
    render(
      <Popover label="Rates" open onOpenChange={(open) => heard.push(open)} content={<button>Book</button>}>
        <button>Rates</button>
      </Popover>,
    );
    assert.ok(document.activeElement === document.body, "one that's open from the start takes no focus");
    fireEvent.click(button("Rates"));
    assert.deepEqual(heard, [false]);
    assert.ok(button("Book"));
  });

  it("opens under a resting mouse, and a press keeps it", async () => {
    render(
      <Popover label="Morag" openOn="hover" content={<p>Sixth stay</p>}>
        <button>Morag</button>
      </Popover>,
    );
    const name = button("Morag");
    fireEvent.pointerEnter(name, { pointerType: "touch" });
    assert.ok(screen.queryByText("Sixth stay") === null);
    fireEvent.pointerEnter(name, { pointerType: "mouse" });
    assert.ok(screen.queryByText("Sixth stay") === null);
    await screen.findByText("Sixth stay");
    assert.ok(document.activeElement === document.body);
    fireEvent.pointerLeave(name, { pointerType: "mouse" });
    await closes("Sixth stay");

    fireEvent.pointerEnter(name, { pointerType: "mouse" });
    await screen.findByText("Sixth stay");
    fireEvent.click(name);
    fireEvent.pointerLeave(name, { pointerType: "mouse" });
    await new Promise((done) => setTimeout(done, 300));
    assert.ok(screen.getByText("Sixth stay"));
    fireEvent.click(name);
    await closes("Sixth stay");
  });

  it("leaves nothing behind in StrictMode, even while open", () => {
    const view = render(
      <StrictMode>
        <Popover label="Rates" content={<button>Book</button>}>
          <button>Rates</button>
        </Popover>
      </StrictMode>,
    );
    fireEvent.click(button("Rates"));
    isFocused(button("Book"));
    view.unmount();
  });
});
