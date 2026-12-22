import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { assertClean, intersect, resetStubs } from "../../test/stubs";
import { Counter } from "./index";

/** The wheels' positions and the marks between them, those on their way out in brackets. */
const face = (root: Element | null): string =>
  Array.from(root?.querySelectorAll<HTMLElement>(".anwyn-counter-wheel, .anwyn-counter-mark") ?? [], (el) => {
    const shown = el.style.getPropertyValue("--anwyn-counter-turn") || el.textContent;
    return el.dataset.leaving ? `(${shown})` : shown;
  }).join(" ");

describe("Counter", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("rolls on up and back down, adding and closing places", () => {
    const ref = createRef<HTMLSpanElement>();
    const { container, rerender } = render(<Counter ref={ref} className="c" value={99} />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(ref.current, root);
    assert.equal(root.className, "anwyn-counter c");
    assert.equal(face(root), "9 9");
    rerender(<Counter value={100} />);
    assert.equal(face(root), "1 10 10");
    rerender(<Counter value={98} />);
    assert.equal(face(root), "(1) 9 8");
    const leaving = root.querySelector("[data-leaving]");
    assert.ok(leaving);
    // jsdom has no AnimationEvent, so React listens for the old name there.
    fireEvent(leaving, new window.Event("webkitAnimationEnd", { bubbles: true }));
    assert.equal(face(root), "9 8");
  });

  it("waits to be seen before it rolls, but always says the real number", () => {
    const { container, unmount } = render(<Counter value={12} from={0} />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(face(root), "0");
    assert.equal(root.firstElementChild?.textContent, "12");
    act(() => intersect(root, true));
    assert.equal(face(root), "1 2");
    unmount();
    assertClean();
  });

  it("takes over from a server that spells the number differently", () => {
    const box = document.createElement("div");
    const counter = <Counter value={5} format={{ style: "currency", currency: "NPR" }} />;
    box.innerHTML = renderToString(counter).replaceAll("5.00", "५");
    const errors: unknown[] = [];
    render(counter, { container: box, hydrate: true, onRecoverableError: (error) => errors.push(error) });
    assert.deepEqual(errors, []);
    assert.equal(box.querySelectorAll(".anwyn-counter-wheel").length, 3);
    assert.ok(!box.textContent.includes("५"));
  });

  it("isn't disturbed by options written inline", () => {
    const { container, rerender } = render(<Counter value={5} format={{ style: "currency", currency: "USD" }} />);
    const before = container.innerHTML;
    rerender(<Counter value={5} format={{ style: "currency", currency: "USD" }} />);
    assert.equal(container.innerHTML, before);
  });
});
