import assert from "node:assert/strict";
import { afterEach, before, beforeEach, describe, it, mock } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { confirm, Confirmer } from "./index";
import type { ConfirmOptions } from "./types";

const settle = (): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, 0)));
const button = (name: string): HTMLButtonElement => screen.getByRole<HTMLButtonElement>("button", { name });
const asked = (): HTMLElement | null => screen.queryByRole("alertdialog");

/** Asks from a button in a list, and gives what comes of it. */
async function ask(options: ConfirmOptions): Promise<{ said: () => boolean | null; from: HTMLElement }> {
  let said: boolean | null = null;
  const from = button("Remove");
  from.focus();
  fireEvent.click(from);
  act(() => void confirm(options).then((yes) => (said = yes)));
  await settle();
  return { said: () => said, from };
}

function Page() {
  return (
    <StrictMode>
      <ul data-testid="list">
        <li>
          <button type="button">Remove</button>
        </li>
      </ul>
      <Confirmer />
    </StrictMode>
  );
}

describe("confirm", () => {
  before(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      if (!this.open) return;
      this.open = false;
      // Late, as the browser tells it.
      setTimeout(() => this.dispatchEvent(new window.Event("close")));
    };
    Element.prototype.getAnimations = () => [];
  });
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("starts on the safe answer when it's dangerous, takes Escape for no, and gives the focus back", async () => {
    render(<Page />);
    const { said, from } = await ask({ title: "Delete the loft?", danger: true, action: "Delete" });
    assert.ok(document.activeElement === button("Cancel"));
    assert.equal(said(), null);
    fireEvent(asked() ?? document.body, new window.Event("cancel", { cancelable: true }));
    await settle();
    assert.equal(said(), false);
    assert.equal(asked(), null);
    assert.ok(document.activeElement === from);
  });

  it("waits for the word", async () => {
    render(<Page />);
    const { said } = await ask({ title: "Delete?", type: "loft" });
    const field = screen.getByRole<HTMLInputElement>("textbox");
    assert.ok(document.activeElement === field);
    fireEvent.click(button("Confirm"));
    await settle();
    assert.equal(said(), null);
    fireEvent.change(field, { target: { value: " Loft " } });
    fireEvent.click(button("Confirm"));
    await settle();
    assert.equal(said(), true);
  });

  it("stays while yes is under way, says why it failed, and can be tried again", async () => {
    render(<Page />);
    let calls = 0;
    const { said } = await ask({
      title: "Delete?",
      onConfirm: () => (++calls === 1 ? Promise.reject(new Error("Someone is staying there")) : Promise.resolve()),
    });
    fireEvent.click(button("Confirm"));
    await settle();
    assert.equal(screen.getByRole("alert").textContent, "Someone is staying there");
    assert.equal(said(), null);
    fireEvent.click(button("Confirm"));
    await settle();
    assert.equal(said(), true);
    assert.equal(calls, 2);
  });

  it("offers a way out of a yes that never settles", async () => {
    render(<Page />);
    const { said } = await ask({ title: "Delete?", onConfirm: () => new Promise(() => undefined) });
    mock.timers.enable({ apis: ["setTimeout"] });
    fireEvent.click(button("Confirm"));
    fireEvent.click(button("Cancel"));
    fireEvent(asked() ?? document.body, new window.Event("cancel", { cancelable: true }));
    assert.ok(asked());
    act(() => mock.timers.tick(8000));
    fireEvent.click(button("Leave"));
    mock.timers.reset();
    await settle();
    assert.equal(said(), false);
  });

  it("asks the next one after, and hands the focus to the list once the button has gone", async () => {
    render(<Page />);
    const { said, from } = await ask({ title: "First?" });
    act(() => void confirm({ title: "Second?" }));
    assert.equal(screen.getAllByRole("alertdialog").length, 1);
    fireEvent.click(button("Confirm"));
    await settle();
    assert.equal(said(), true);
    assert.ok(screen.getByRole("heading", { name: "Second?" }));
    fireEvent.click(button("Cancel"));
    await settle();
    const list = screen.getByTestId("list");
    from.closest("li")?.remove();
    await settle();
    assert.ok(document.activeElement === list);
  });
});
