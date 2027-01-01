import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Notifications, type Notice } from "./index";

const note = (id: string, more: Partial<Notice> = {}): Notice => ({
  id,
  title: id,
  at: new Date(Date.now() - 60000),
  ...more,
});
const two = [note("a"), note("b", { at: new Date(Date.now() - 120000) })];
const rows = (): string[] => [...document.querySelectorAll("article")].map((el) => el.dataset.id ?? "");
const press = (name: string | RegExp, n = 0): void => {
  const button = screen.getAllByRole("button", { name })[n];
  assert.ok(button);
  act(() => {
    fireEvent.click(button);
  });
};
const focus = (name: string | RegExp): void => act(() => screen.getByRole("button", { name }).focus());
const key = (name: string): void => {
  act(() => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: name });
  });
};
/** The row with the focus. */
const at = (): string | undefined => document.activeElement?.closest<HTMLElement>("[data-id]")?.dataset.id;
const pass = async (ms: number): Promise<void> => {
  await act(async () => {
    mock.timers.tick(ms);
    await Promise.resolve();
  });
  await act(async () => {
    await Promise.resolve();
  });
};

describe("The focus in Notifications", () => {
  beforeEach(() => {
    resetStubs();
    mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  });
  afterEach(() => {
    cleanup();
    mock.timers.reset();
  });

  it("holds new ones while the list has the focus, and says how many", async () => {
    const view = render(<Notifications items={two} />);
    act(() => document.querySelector("article")?.focus());
    view.rerender(<Notifications items={[note("c", { at: new Date() }), ...two]} />);
    assert.deepEqual(rows(), ["a", "b"]);
    await pass(1);
    assert.equal(screen.getByRole("status").textContent, "1 new");
    focus(/1 new/);
    press(/1 new/);
    assert.deepEqual(rows(), ["c", "a", "b"]);
    assert.equal(at(), "c");
  });

  it("leaves the focus where it has gone since Enter on a row that was read", () => {
    const items = two.map((one) => ({ ...one, read: true }));
    const view = render(
      <>
        <input />
        <Notifications items={items} />
      </>,
    );
    act(() => document.querySelector("article")?.focus());
    key("Enter");
    key("ArrowDown");
    assert.equal(at(), "b");
    key("Enter");
    act(() => document.querySelector("input")?.focus());
    view.rerender(
      <>
        <input />
        <Notifications items={[...items]} />
      </>,
    );
    assert.equal(document.activeElement?.tagName, "INPUT");
  });

  it("counts and lets in only what the filter shows, and takes no focus later", () => {
    const list = (more: Notice[]) => (
      <>
        <input />
        <Notifications items={[...more, ...two]} filter />
      </>
    );
    const c = note("c", { at: new Date(), read: true });
    const view = render(list([]));
    press("Unread");
    act(() => document.querySelector("article")?.focus());
    view.rerender(list([c]));
    assert.equal(screen.queryByRole("button", { name: /new/ }), null);
    view.rerender(list([note("d", { at: new Date() }), c]));
    focus(/1 new/);
    press(/1 new/);
    assert.deepEqual(rows(), ["d", "a", "b"]);
    assert.equal(at(), "d");
    act(() => document.querySelector("input")?.focus());
    view.rerender(list([note("d", { at: new Date() }), { ...c, read: false }]));
    assert.ok(rows().includes("c") || screen.getByRole("button", { name: /1 new/ }));
    assert.equal(document.activeElement?.tagName, "INPUT");
  });

  it("goes to the first older row when their button goes", async () => {
    const more = [note("c", { at: new Date(1000) }), note("d", { at: new Date(0) })];
    const view = render(<Notifications items={two} more onMore={() => Promise.resolve()} />);
    focus("Show older");
    press("Show older");
    await pass(1);
    view.rerender(<Notifications items={[...two, ...more]} more onMore={() => Promise.resolve()} />);
    assert.equal(document.activeElement?.textContent, "Show older");
    view.rerender(<Notifications items={[...two, ...more]} />);
    assert.equal(at(), "c");
  });

  it("goes to a row when the focused button for new ones is taken back", () => {
    const view = render(<Notifications items={two} />);
    act(() => document.querySelector("article")?.focus());
    view.rerender(<Notifications items={[note("c", { at: new Date() }), ...two]} />);
    focus(/1 new/);
    view.rerender(<Notifications items={two} />);
    assert.equal(at(), "a");
  });

  it("goes to the undo of a row removed by key, and back", () => {
    render(<Notifications items={two} />);
    act(() => document.querySelector("article")?.focus());
    key("Delete");
    assert.equal(document.activeElement?.textContent, "Undo");
    press("Undo");
    assert.ok(document.activeElement === document.querySelector("article"));
  });

  it("still holds when only the window was left, and lets in when the list was", () => {
    const list = (more: Notice[]) => (
      <>
        <input />
        <Notifications items={[...more, ...two]} />
      </>
    );
    const view = render(list([]));
    const first = document.querySelector("article");
    act(() => first?.focus());
    act(() => void fireEvent.focusOut(first ?? document.body));
    view.rerender(list([note("c", { at: new Date() })]));
    assert.deepEqual(rows(), ["a", "b"]);
    view.rerender(list([]));
    act(() => document.querySelector("input")?.focus());
    view.rerender(list([note("d", { at: new Date() })]));
    assert.deepEqual(rows(), ["d", "a", "b"]);
  });

  it("leaves the keys to a field of the app's own", () => {
    render(<Notifications items={[note("a", { action: <input /> }), note("b")]} />);
    act(() => document.querySelector("input")?.focus());
    for (const name of ["End", "ArrowDown"]) key(name);
    assert.equal(document.activeElement?.tagName, "INPUT");
  });
});
