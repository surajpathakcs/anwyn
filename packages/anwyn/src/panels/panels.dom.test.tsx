import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Panels } from "./index";

const items = ["One", "Two", "Three", "Four"].map((title) => ({
  id: title.toLowerCase(),
  title,
  detail: <a href="#more">More on {title}</a>,
  src: `/${title}.jpg`,
  alt: `Photo ${title}`,
}));
const wait = (ms: number): Promise<void> => act(() => new Promise<void>((done) => void setTimeout(done, ms)));
const button = (name: string): HTMLElement => screen.getByRole("button", { name });
/** The titles of the open panels, by the buttons; the panels themselves must agree. */
const open = (): (string | null)[] => {
  const titles = screen.getAllByRole("button", { expanded: true }).map((el) => el.textContent);
  const panels = [...document.querySelectorAll("li[data-open]")].map((el) => el.querySelector("button")?.textContent);
  assert.deepEqual(panels, titles);
  return titles;
};
/** Moves a pointer onto a panel's photo, from another one's or from outside, with the events a browser sends. */
const point = (to: string, { from, pointerType = "mouse" }: { from?: string; pointerType?: string } = {}): void => {
  const target = screen.getByAltText(`Photo ${to}`);
  const before = from === undefined ? null : screen.getByAltText(`Photo ${from}`);
  if (before) fireEvent.pointerOut(before, { pointerType, relatedTarget: target });
  fireEvent.pointerOver(target, { pointerType, relatedTarget: before });
  fireEvent.pointerMove(target, { pointerType });
};

describe("Panels", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names everything, and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Panels ref={ref} className="c" data-x="1" label="Rooms" items={items} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-panels c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("list", { name: "Rooms" }));
    assert.equal(screen.getAllByRole("button").length, 4);
    assert.deepEqual(open(), ["One"]);
    for (const { title } of items) {
      const words = document.getElementById(button(title).getAttribute("aria-controls") ?? "");
      assert.ok(words?.textContent.includes(`More on ${title}`));
    }
  });

  it("opens by a press, says so once, and always keeps one open", () => {
    const seen: string[] = [];
    render(<Panels label="Rooms" items={items} defaultValue="two" onValueChange={(id) => seen.push(id)} />);
    assert.deepEqual(open(), ["Two"]);
    fireEvent.click(button("Three"));
    assert.deepEqual(open(), ["Three"]);
    assert.deepEqual(seen, ["three"]);
    fireEvent.click(button("Three")); // already open
    assert.deepEqual(open(), ["Three"]);
    assert.deepEqual(seen, ["three"]);
  });

  it("stays where value says", () => {
    const seen: string[] = [];
    const panels = (value: string) => (
      <Panels label="Rooms" items={items} value={value} onValueChange={(id) => seen.push(id)} />
    );
    const { rerender } = render(panels("two"));
    fireEvent.click(button("Three"));
    assert.deepEqual(open(), ["Two"]);
    assert.deepEqual(seen, ["three"]);
    rerender(panels("three"));
    assert.deepEqual(open(), ["Three"]);
    rerender(panels("nowhere"));
    assert.deepEqual(open(), ["One"]);
  });

  it("renders without any items", () => {
    render(<Panels label="Rooms" items={[]} />);
    assert.ok(screen.getByRole("list", { name: "Rooms" }));
    assert.equal(screen.queryAllByRole("button").length, 0);
  });

  it("moves the focus with the arrows, Home and End, and opens nothing", () => {
    const seen: string[] = [];
    render(<Panels label="Rooms" items={items} onValueChange={(id) => seen.push(id)} />);
    act(() => button("One").focus());
    for (const [key, title] of [
      ["ArrowRight", "Two"],
      ["ArrowDown", "Three"],
      ["ArrowLeft", "Two"],
      ["End", "Four"],
      ["ArrowUp", "Three"],
      ["Home", "One"],
    ] as const) {
      fireEvent.keyDown(document.activeElement ?? document.body, { key });
      assert.equal(document.activeElement?.textContent, title, key);
      assert.ok(document.activeElement === button(title));
    }
    assert.deepEqual(open(), ["One"]);
    assert.deepEqual(seen, []);
  });

  it("keeps the words of closed panels out of reach", () => {
    render(<Panels label="Rooms" items={items} />);
    const reachable = (): boolean[] =>
      [...document.querySelectorAll(".anwyn-panels-words")].map((words) => !words.hasAttribute("inert"));
    assert.deepEqual(reachable(), [true, false, false, false]);
    fireEvent.click(button("Four"));
    assert.deepEqual(reachable(), [false, false, false, true]);
  });

  it("opens under a mouse that rests, not under one passing through", async () => {
    const seen: string[] = [];
    render(<Panels label="Rooms" items={items} onValueChange={(id) => seen.push(id)} />);
    point("Two");
    point("Three", { from: "Two" });
    assert.deepEqual(open(), ["One"]);
    await wait(200);
    assert.deepEqual(open(), ["Three"]);
    assert.deepEqual(seen, ["three"]);
  });

  it("doesn't open for a mouse that has left again", async () => {
    render(<Panels label="Rooms" items={items} />);
    point("Two");
    fireEvent.pointerOut(screen.getByAltText("Photo Two"), { pointerType: "mouse", relatedTarget: document.body });
    await wait(200);
    assert.deepEqual(open(), ["One"]);
  });

  it("leaves touch to the tap", async () => {
    render(<Panels label="Rooms" items={items} />);
    point("Two", { pointerType: "touch" });
    await wait(200);
    assert.deepEqual(open(), ["One"]);
    fireEvent.click(button("Two"));
    assert.deepEqual(open(), ["Two"]);
  });

  it('opens only by a press with openOn="press"', async () => {
    render(<Panels label="Rooms" items={items} openOn="press" />);
    point("Two");
    await wait(200);
    assert.deepEqual(open(), ["One"]);
    fireEvent.click(button("Two"));
    assert.deepEqual(open(), ["Two"]);
  });

  it("leaves nothing behind when it goes in the middle of the wait", async () => {
    const seen: string[] = [];
    const { unmount } = render(<Panels label="Rooms" items={items} onValueChange={(id) => seen.push(id)} />);
    point("Two");
    unmount();
    assertClean();
    await wait(200);
    assert.deepEqual(seen, []);
  });
});
