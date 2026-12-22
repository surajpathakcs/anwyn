import assert from "node:assert/strict";
import { setTimeout as nodeSetTimeout } from "node:timers";
import { afterEach, before, beforeEach, describe, it, mock } from "node:test";
import { StrictMode, createRef, type CSSProperties, type ReactElement, type Ref } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Anatomy, type AnatomyProps } from "./index";

// Real time, in small steps: state changes made by a timer only render when the surrounding act() ends,
// and the next timer (a fade after a grace period) starts from that render.
async function sleep(ms: number): Promise<void> {
  for (let spent = 0; spent < ms; spent += 50) {
    await act(async () => {
      await new Promise<void>((r) => nodeSetTimeout(r, 50));
    });
  }
}
const overlay = (): HTMLElement | null => document.querySelector<HTMLElement>(".anwyn-an");
const texts = (): string[] => [...document.querySelectorAll(".anwyn-an text")].map((t) => t.textContent);
const pointer = (el: Element, type: string, pointerType = "mouse"): void => {
  act(() => {
    el.dispatchEvent(new PointerEvent(type, { pointerType }));
  });
};
const REDUCED = "(prefers-reduced-motion: reduce)";

function Card({ padding = "24px 32px", extra, ref }: { padding?: string; extra?: ReactElement; ref?: Ref<HTMLDivElement> }): ReactElement {
  return (
    <div ref={ref} className="card" style={{ display: "flex", padding }}>
      <div className="a" />
      <div className="b" />
      <div className="c" data-anwyn-measure="third" />
      {extra}
    </div>
  );
}

/** Gives the card its size and its three parts their boxes, as a layout engine would. */
function place(child: Element): void {
  resize(child, 320, 96);
  [32, 112, 192].forEach((x, k) => {
    const part = child.children[k];
    part.getBoundingClientRect = () => ({ x, y: 24, left: x, top: 24, width: 64, height: 48, right: x + 64, bottom: 72 }) as DOMRect;
  });
}

function mountCard(props: Partial<AnatomyProps> = {}, strict = false) {
  const ui = (p: Partial<AnatomyProps>): ReactElement => (
    <Anatomy {...p}>
      <Card />
    </Anatomy>
  );
  const view = render(strict ? <StrictMode>{ui(props)}</StrictMode> : ui(props));
  const child = view.container.firstElementChild as HTMLElement;
  place(child);
  return { ...view, child, ui };
}

/** Pointer in, in view, two frames: the drawing is up. */
function reveal(child: Element): void {
  pointer(child, "pointerenter");
  act(() => intersect(child, true));
  act(() => frames.run(2));
}

describe("Anatomy", () => {
  before(() => {
    // test/stubs.ts points the global setTimeout at the jsdom window's, whose own implementation calls the
    // global one: every timer then recurses forever. Anatomy uses window.setTimeout (still tracked by the
    // stubs), so the global goes back to Node's real one here.
    globalThis.setTimeout = nodeSetTimeout;
  });
  beforeEach(resetStubs);
  afterEach(() => {
    cleanup();
    mock.restoreAll();
  });

  it("changes nothing on the page side", () => {
    const { container, child } = mountCard();
    const bare = render(<Card />);
    assert.equal(container.innerHTML, bare.container.innerHTML);
    assert.equal(child.className, "card");
  });

  it("gives the child's own refs the element and keeps its handlers", () => {
    const object = createRef<HTMLButtonElement>();
    let seen: HTMLButtonElement | null = null;
    let clicks = 0;
    const { container } = render(
      <Anatomy>
        <button
          type="button"
          ref={object}
          onClick={() => {
            clicks++;
          }}
        >
          Go
        </button>
      </Anatomy>,
    );
    const button = container.firstElementChild as HTMLButtonElement;
    assert.equal(object.current, button);
    act(() => button.click());
    assert.equal(clicks, 1);
    cleanup();
    render(
      <Anatomy>
        <button
          type="button"
          ref={(node) => {
            seen = node;
          }}
        >
          Go
        </button>
      </Anatomy>,
    );
    assert.equal(seen, document.querySelector("button"));
  });

  it("draws on hover and removes itself after leaving", async () => {
    const { child } = mountCard();
    assert.equal(overlay(), null);
    reveal(child);
    const root = overlay();
    assert.ok(root);
    assert.equal(root.getAttribute("aria-hidden"), "true");
    assert.equal(root.dataset.anwynState, "drawing");
    assert.equal(root.dataset.anwynTheme, "auto");
    assert.ok(root.querySelector("path.anwyn-an-box"));
    assert.equal(root.querySelectorAll("path.anwyn-an-handle").length, 4);
    assert.ok(texts().includes("320") && texts().includes("96"));
    await sleep(950);
    assert.equal(overlay()?.dataset.anwynState, "shown");
    pointer(child, "pointerleave");
    await sleep(400);
    assert.equal(overlay(), null);
  });

  it("shows while keyboard focus is inside", async () => {
    // jsdom either matches :focus-visible on a focused element or throws; Anatomy counts both as keyboard focus.
    const { child } = mountCard();
    const inner = document.createElement("button");
    child.appendChild(inner);
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    act(() => inner.focus());
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(overlay());
    act(() => outside.focus());
    await sleep(400);
    assert.equal(overlay(), null);
    outside.remove();
  });

  it("shows on touch and lets go two seconds after lifting", async () => {
    const { child } = mountCard();
    pointer(child, "pointerdown", "touch");
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(overlay());
    pointer(child, "pointerup", "touch");
    await sleep(1000);
    assert.ok(overlay());
    await sleep(1400);
    assert.equal(overlay(), null);
  });

  it("show=always draws once the element is in view", () => {
    const { child } = mountCard({ show: "always" });
    assert.equal(overlay(), null);
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(overlay());
  });

  it("is driven by `open` when given, and only reports hover", () => {
    const calls: boolean[] = [];
    const { child, rerender, ui } = mountCard({ open: false, onOpenChange: (v) => calls.push(v) });
    pointer(child, "pointerenter");
    assert.deepEqual(calls, [true]);
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.equal(overlay(), null);
    rerender(ui({ open: true, onOpenChange: (v) => calls.push(v) }));
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(overlay());
  });

  it("appears complete at once with reduced motion, and goes without a fade", async () => {
    setMedia(REDUCED, true);
    const { child } = mountCard();
    reveal(child);
    assert.equal(overlay()?.dataset.anwynState, "still");
    pointer(child, "pointerleave");
    await sleep(300);
    assert.equal(overlay(), null);
  });

  it("puts className and style on the drawing, not the element", () => {
    const style = { "--anwyn-an-accent": "red" } as CSSProperties;
    const { child } = mountCard({ show: "always", className: "mine", style, theme: "dark" });
    act(() => intersect(child, true));
    act(() => frames.run(2));
    const root = overlay();
    assert.ok(root);
    assert.ok(root.classList.contains("mine"));
    assert.equal(root.style.getPropertyValue("--anwyn-an-accent"), "red");
    assert.equal(root.dataset.anwynTheme, "dark");
    assert.equal(child.classList.contains("mine"), false);
    assert.equal(child.getAttribute("style")?.includes("--anwyn-an-accent"), false);
  });

  it("has nothing focusable or readable in the drawing", () => {
    const { child } = mountCard({ show: "always" });
    act(() => intersect(child, true));
    act(() => frames.run(2));
    const root = overlay();
    assert.ok(root);
    assert.equal(root.querySelector("a, button, input, select, textarea, [tabindex]"), null);
    assert.equal(root.querySelector("svg")?.getAttribute("focusable"), "false");
  });

  it("warns once and draws nothing for display: contents", () => {
    const warn = mock.method(console, "warn", () => {});
    const { container } = render(
      <Anatomy show="always">
        <div style={{ display: "contents" }}>x</div>
      </Anatomy>,
    );
    const child = container.firstElementChild as HTMLElement;
    resize(child, 100, 40);
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.equal(warn.mock.callCount(), 1);
    assert.ok(String(warn.mock.calls[0].arguments[0]).startsWith("[anwyn] Anatomy: the element has display: contents"));
    assert.equal(overlay()?.querySelector("path, text") ?? null, null);
  });

  it("warns when the child doesn't pass the ref on", () => {
    const warn = mock.method(console, "warn", () => {});
    function NoRef(): ReactElement {
      return <p>plain</p>;
    }
    const { container } = render(
      <Anatomy>
        <NoRef />
      </Anatomy>,
    );
    assert.equal(container.innerHTML, "<p>plain</p>");
    assert.equal(warn.mock.callCount(), 1);
    assert.ok(String(warn.mock.calls[0].arguments[0]).includes("didn't attach the ref"));
  });

  it("warns when the child is not an element", () => {
    const warn = mock.method(console, "warn", () => {});
    // A string is not allowed by the types; this is what a careless caller does.
    const text = "hello" as unknown as ReactElement;
    const { container } = render(<Anatomy>{text}</Anatomy>);
    assert.equal(container.textContent, "hello");
    assert.equal(warn.mock.callCount(), 1);
    assert.ok(String(warn.mock.calls[0].arguments[0]).includes("exactly one element"));
  });

  it("measures again when the element's style changes", async () => {
    const { child, rerender } = mountCard({ show: "always" });
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(texts().includes("24"));
    rerender(
      <Anatomy show="always">
        <Card padding="12px 32px" />
      </Anatomy>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    act(() => frames.run(2));
    assert.equal(texts().includes("24"), false);
    assert.ok(texts().includes("12"));
  });

  it("leaves nothing running after unmount", () => {
    const { child, unmount } = mountCard({ show: "always" });
    act(() => intersect(child, true));
    act(() => frames.run(2));
    assert.ok(overlay());
    unmount();
    assert.equal(overlay(), null);
    assertClean();
  });

  it("works under StrictMode and cleans up", async () => {
    const { child, unmount } = mountCard({}, true);
    reveal(child);
    assert.ok(overlay());
    pointer(child, "pointerleave");
    await sleep(400);
    assert.equal(overlay(), null);
    unmount();
    assertClean();
  });
});
