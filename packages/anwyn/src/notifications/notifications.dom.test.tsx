import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Bell, Notifications, type Notice } from "./index";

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
const pass = async (ms: number): Promise<void> => {
  await act(async () => {
    mock.timers.tick(ms);
    await Promise.resolve();
  });
  await act(async () => {
    await Promise.resolve();
  });
};

describe("Notifications", () => {
  beforeEach(() => {
    resetStubs();
    mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  });
  afterEach(() => {
    cleanup();
    mock.timers.reset();
  });

  it("removes after the time for undoing, once, and not if undone", async () => {
    const asked: string[][] = [];
    render(
      <StrictMode>
        <Notifications items={two} onRemove={(ids) => void asked.push(ids)} />
      </StrictMode>,
    );
    press("Remove");
    press("Undo");
    await pass(6000);
    assert.deepEqual(asked, []);
    press("Remove", 1);
    await pass(5000);
    assert.deepEqual(asked, [["b"]]);
    assert.deepEqual(rows(), ["a"]);
    // Still in items: the app kept it.
    await pass(400);
    assert.deepEqual(rows(), ["a", "b"]);
  });

  it("brings back what's rejected or thrown, and leaves out what never settles", async () => {
    for (const [answer, left] of [
      [() => Promise.reject(new Error("no")), 2],
      [
        () => {
          throw new Error("no");
        },
        2,
      ],
      [() => new Promise(() => {}), 1],
    ] as const) {
      render(<Notifications items={two} onRemove={answer} />);
      press("Remove");
      await pass(5000);
      await pass(1000);
      assert.equal(rows().length, left);
      assert.equal(screen.getByRole("alert").textContent !== "", left === 2);
      cleanup();
    }
  });

  it("still asks when it's taken away before the time is up", () => {
    const asked: string[][] = [];
    const view = render(<Notifications items={two} onRemove={(ids) => void asked.push(ids)} />);
    press("Remove");
    view.unmount();
    assert.deepEqual(asked, [["a"]]);
  });

  it("asks when the page is left before the time is up, and only once", async () => {
    const asked: string[][] = [];
    render(<Notifications items={two} onRemove={(ids) => void asked.push(ids)} />);
    press("Remove");
    act(() => void window.dispatchEvent(new window.Event("pagehide")));
    assert.deepEqual(asked, [["a"]]);
    await pass(6000);
    assert.equal(asked.length, 1);
  });

  it("says nothing of older ones, and does of the first to come", async () => {
    const view = render(<Notifications items={two} />);
    view.rerender(<Notifications items={[...two, note("old", { at: new Date(0) })]} />);
    await pass(1);
    assert.equal(screen.getByRole("status").textContent, "");
    cleanup();
    const other = render(<Notifications items={[]} />);
    other.rerender(<Notifications items={two} />);
    await pass(1);
    assert.equal(screen.getByRole("status").textContent, "2 new");
  });

  it("opens the link for a press on the words, beside the page with a key held, and reads once", () => {
    const asked: string[][] = [];
    let pressed = 0;
    const opened: unknown[] = [];
    const open = window.open.bind(window);
    window.open = (...args) => (opened.push(...args.slice(0, 2).map(String)), null);
    render(
      <Notifications
        items={[note("a", { text: "words", href: "#a" }), note("b", { text: "others", href: "#b" })]}
        onRead={(ids) => void asked.push(ids)}
        onClick={(event) => {
          event.preventDefault();
          if ((event.target as Element).matches("a")) pressed++;
        }}
      />,
    );
    act(() => void fireEvent.click(screen.getByText("words"), { metaKey: true }));
    window.open = open;
    assert.deepEqual([pressed, opened.length, opened[1]], [0, 2, "_blank"]);
    assert.match(String(opened[0]), /#a$/);
    act(() => void fireEvent.click(screen.getByText("others")));
    assert.equal(pressed, 1);
    assert.deepEqual(asked, [["a"], ["b"]]);
  });

  it("reads by the dot and all at once, and takes it back when refused", async () => {
    let refuse = true;
    const asked: string[][] = [];
    render(
      <Notifications
        items={two}
        onRead={(ids) => {
          asked.push(ids);
          return refuse ? Promise.reject(new Error("no")) : undefined;
        }}
      />,
    );
    press(/Mark as read/);
    await pass(1);
    assert.equal(screen.getAllByRole("button", { name: /Mark as read/ }).length, 2);
    assert.match(screen.getByRole("alert").textContent, /read/);
    refuse = false;
    press("Mark all read");
    assert.deepEqual(asked.at(-1), ["a", "b"]);
    assert.equal(screen.queryByRole("button", { name: /Mark as read/ }), null);
    press("Mark all read");
    assert.equal(asked.length, 2);
  });

  it("is unread again when the same id comes later", () => {
    const view = render(<Notifications items={two} />);
    press(/Mark as read/);
    view.rerender(<Notifications items={[note("a", { at: new Date() }), two[1] ?? note("b")]} />);
    assert.equal(screen.getAllByRole("button", { name: /Mark as read/ }).length, 2);
  });

  it("keeps one that comes again while its undo is offered", async () => {
    const asked: string[][] = [];
    const view = render(<Notifications items={two} onRemove={(ids) => void asked.push(ids)} />);
    press("Remove");
    view.rerender(<Notifications items={[note("a", { at: new Date() }), two[1] ?? note("b")]} />);
    await pass(6000);
    assert.deepEqual(asked, []);
    assert.equal(screen.queryByRole("button", { name: "Undo" }), null);
  });

  it("stacks a thread and removes it together", async () => {
    const asked: string[][] = [];
    const items = [note("a", { group: "t" }), note("b", { group: "t", at: new Date(0) })];
    render(<Notifications items={items} onRemove={(ids) => void asked.push(ids)} />);
    assert.deepEqual(rows(), ["a"]);
    press("1 earlier");
    assert.deepEqual(rows(), ["a", "b"]);
    press("Hide earlier");
    press("Remove");
    await pass(5000);
    assert.deepEqual(asked, [["a", "b"]]);
  });

  it("keeps a read one among the unread until asked again", () => {
    render(<Notifications items={two} filter />);
    press("Unread");
    press(/Mark as read/);
    assert.deepEqual(rows(), ["a", "b"]);
    press("All");
    press("Unread");
    assert.deepEqual(rows(), ["b"]);
  });

  it("asks for older ones, once at a time, and says when it couldn't", async () => {
    let times = 0;
    render(<Notifications items={two} more onMore={() => (++times, Promise.reject(new Error("no")))} />);
    press("Show older");
    await pass(1);
    assert.equal(times, 1);
    assert.ok(screen.getByText(/load older/));
  });

  it("rolls its count and nods only when it grows", () => {
    const view = render(<Bell count={1} />);
    assert.equal(document.querySelector("[data-nod]"), null);
    view.rerender(<Bell count={2} />);
    assert.ok(document.querySelector("[data-nod]"));
    assert.equal(document.querySelector("[data-way]")?.getAttribute("data-way"), "up");
    view.rerender(<Bell count={0} />);
    assert.equal(document.querySelector(".anwyn-bell-count"), null);
  });
});
