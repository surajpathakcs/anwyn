import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, resetStubs } from "../../test/stubs";
import { Preview, Tooltip } from "./index";

const wait = (ms: number): Promise<void> =>
  act(async () => {
    await new Promise<void>((done) => setTimeout(done, ms));
  });
const out = (): string[] => [...document.querySelectorAll("[data-anwyn-open]")].map((el) => el.textContent);
const button = (name: string): HTMLElement => screen.getByRole("button", { name });
const enter = (el: HTMLElement, pointerType = "mouse"): void => void fireEvent.pointerEnter(el, { pointerType });

const two = (
  <StrictMode>
    <Tooltip content="Makes it bold" shortcut="Ctrl B" delay={20}>
      <button type="button" aria-describedby="own">
        Bold
      </button>
    </Tooltip>
    <Tooltip content="Slants it" delay={20}>
      <button type="button">Italic</button>
    </Tooltip>
  </StrictMode>
);

describe("Tooltip", () => {
  beforeEach(() => {
    resetStubs();
    frames.step(1000); // long after any earlier pill left
  });
  afterEach(cleanup);

  it("describes its element before it's shown, and keeps the element's own words and handlers", () => {
    const ref = createRef<HTMLButtonElement>();
    let clicks = 0;
    render(
      <Tooltip content="Help">
        <button ref={ref} type="button" aria-describedby="own" onClick={() => clicks++}>
          Ask
        </button>
      </Tooltip>,
    );
    const tip = screen.getByRole("tooltip", { hidden: true });
    assert.equal(button("Ask").getAttribute("aria-describedby"), `own ${tip.id}`);
    assert.ok(ref.current === button("Ask"));
    fireEvent.click(button("Ask"));
    assert.equal(clicks, 1);
  });

  it("waits for the mouse, then shows the next one at once", async () => {
    render(two);
    enter(button("Bold"));
    assert.deepEqual(out(), []);
    await wait(40);
    assert.deepEqual(out(), ["Makes it boldCtrlB"]);
    fireEvent.pointerLeave(button("Bold"));
    enter(button("Italic"));
    assert.deepEqual(out(), ["Slants it"]);
  });

  it("ignores taps, shows on focus, and goes on Escape and press", async () => {
    render(two);
    enter(button("Bold"), "touch");
    await wait(40);
    assert.deepEqual(out(), []);
    act(() => button("Italic").focus());
    assert.deepEqual(out(), ["Slants it"]);
    assert.equal(fireEvent.keyDown(document, { key: "Escape" }), false);
    assert.deepEqual(out(), []);
    enter(button("Bold"));
    await wait(40);
    fireEvent.pointerDown(button("Bold"));
    assert.deepEqual(out(), []);
  });

  it("leaves nothing behind", async () => {
    const { unmount } = render(two);
    enter(button("Bold"));
    await wait(40);
    unmount();
    assertClean();
  });
});

describe("Preview", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("is a plain link, with a card nobody has to hear", async () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Preview ref={ref} className="c" href="/castle" title="Dunvegan" site="castle.example" image="/a.jpg">
        the castle
      </Preview>,
    );
    const link = screen.getByRole("link", { name: "the castle" });
    assert.ok(ref.current === link);
    assert.equal(link.className, "anwyn-preview-link c");
    assert.equal(link.getAttribute("aria-describedby"), null);
    enter(link);
    await wait(340);
    assert.deepEqual(out(), ["Dunvegancastle.example"]);
    assert.equal(document.querySelector("[data-anwyn-open]")?.getAttribute("aria-hidden"), "true");
  });

  it("previews a finished link, which keeps its own address in the text and on the card", () => {
    render(
      <Preview render={<a href="#skye" />} title="Skye">
        the island
      </Preview>,
    );
    assert.equal(screen.getByText("the island").getAttribute("href"), "#skye");
    assert.equal(document.querySelector(".anwyn-preview-card")?.getAttribute("href"), "#skye");
    assertClean();
  });

  it("leaves a finished link's ref and id to the link, not to its card", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Preview render={<a ref={ref} id="skye" href="#skye" />} title="Skye">
        the island
      </Preview>,
    );
    assert.equal(ref.current, screen.getByText("the island"));
    assert.equal(document.querySelectorAll("#skye").length, 1);
    assertClean();
  });
});
