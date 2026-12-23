import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs, resize } from "../../test/stubs";
import { Crop } from "./index";

const nothing = (): void => undefined;
const made: string[] = [];
const given: string[] = [];

const proto = HTMLImageElement.prototype;
const kept = (
  [
    [proto, "complete"],
    [proto, "naturalWidth"],
    [proto, "naturalHeight"],
    [URL, "createObjectURL"],
    [URL, "revokeObjectURL"],
  ] as const
).map(([on, name]) => [on, name, Object.getOwnPropertyDescriptor(on, name)] as const);

const get = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);
  assert.ok(el, selector);
  return el;
};
const state = (): string | undefined => get(".anwyn-crop").dataset.anwynState;
const stage = (): HTMLElement => screen.getByRole("group", { name: "Move the photo" });
const slider = (): HTMLInputElement => screen.getByRole("slider", { name: "Zoom" });
const moved = (): string => get(".anwyn-crop-photo").style.transform;
const key = (name: string, more: object = {}): void => void fireEvent.keyDown(stage(), { key: name, ...more });

/** Loads the photo into a frame of 200 px. */
async function arrive(): Promise<void> {
  fireEvent.load(get(".anwyn-crop-photo"));
  await waitFor(() => assert.equal(state(), "ready"));
  act(() => resize(get(".anwyn-crop-frame"), 200, 200));
}

describe("Crop", () => {
  before(() => {
    // jsdom loads no pictures: each is 800 by 400 and on its way until told it arrived.
    Object.defineProperty(proto, "complete", { configurable: true, get: () => false });
    Object.defineProperty(proto, "naturalWidth", { configurable: true, get: () => 800 });
    Object.defineProperty(proto, "naturalHeight", { configurable: true, get: () => 400 });
    URL.createObjectURL = () => {
      made.push(`blob:${String(made.length)}`);
      return made[made.length - 1];
    };
    URL.revokeObjectURL = (url) => void given.push(url);
  });
  after(() => {
    for (const [on, name, was] of kept) if (was) Object.defineProperty(on, name, was);
  });
  beforeEach(() => {
    resetStubs();
    made.length = 0;
    given.length = 0;
  });
  afterEach(cleanup);

  it("moves, zooms, turns and resets by key, in StrictMode", async () => {
    render(
      <StrictMode>
        <Crop src="/a.jpg" alt="A boat" onDone={nothing} />
      </StrictMode>,
    );
    await arrive();
    assert.match(moved(), /^translate\(0px(, 0px)?\) rotate\(0deg\) scale\(1\)/);
    key("ArrowRight");
    assert.match(moved(), /^translate\(4px(, 0px)?\)/);
    key("ArrowLeft", { shiftKey: true });
    assert.match(moved(), /^translate\(-16px(, 0px)?\)/);
    key("ArrowDown"); // no room that way
    assert.match(moved(), /^translate\(-16px(, 0px)?\)/);
    key("+");
    assert.equal(slider().value, "1.2");
    assert.equal(slider().getAttribute("aria-valuetext"), "1.2 times");
    key("0");
    assert.match(moved(), /^translate\(0px(, 0px)?\) rotate\(0deg\) scale\(1\)/);
    key("+", { ctrlKey: true }); // the browser's own
    assert.equal(slider().value, "1");
  });

  it("zooms by the slider, no further than maxZoom", async () => {
    render(<Crop src="/a.jpg" alt="" maxZoom={2} onDone={nothing} />);
    await arrive();
    fireEvent.change(slider(), { target: { value: "1.4" } });
    assert.equal(slider().getAttribute("aria-valuetext"), "1.4 times");
    assert.match(moved(), /scale\(1\.4\)/);
    for (let i = 0; i < 9; i++) key("+");
    assert.equal(slider().value, "2");
  });

  it("says when a photo can't be opened, and starts afresh with another", async () => {
    const { rerender } = render(<Crop src="/bad.jpg" alt="" onDone={nothing} />);
    fireEvent.error(get(".anwyn-crop-photo"));
    await waitFor(() => assert.equal(state(), "error"));
    assert.equal(screen.getByRole("alert").textContent, "This photo can't be opened");
    assert.ok(screen.getByRole<HTMLButtonElement>("button", { name: "Use photo" }).disabled);
    rerender(<Crop src="/a.jpg" alt="" onDone={nothing} />);
    assert.equal(state(), "loading");
    await arrive();
    key("+");
    rerender(<Crop src="/b.jpg" alt="" onDone={nothing} />);
    await arrive();
    assert.equal(slider().value, "1");
    assert.equal(screen.getByRole("alert").textContent, "");
  });

  it("shows the message when the canvas can't give the picture", async () => {
    let done = 0;
    const warn = console.warn;
    console.warn = nothing;
    render(<Crop src="/a.jpg" alt="" onDone={() => done++} />);
    await arrive();
    fireEvent.click(screen.getByRole("button", { name: "Use photo" }));
    await waitFor(() => assert.equal(state(), "error"));
    console.warn = warn;
    assert.equal(done, 0);
  });

  it("gives a blob's object URL back and leaves nothing behind", async () => {
    const { rerender, unmount } = render(
      <StrictMode>
        <Crop src={new Blob(["a"])} alt="" onDone={nothing} />
      </StrictMode>,
    );
    await arrive();
    rerender(
      <StrictMode>
        <Crop src={new Blob(["b"])} alt="" onDone={nothing} />
      </StrictMode>,
    );
    await arrive();
    key("r");
    unmount();
    assert.ok(made.length >= 2);
    assert.deepEqual([...given].sort(), [...made].sort());
    assertClean();
  });
});
