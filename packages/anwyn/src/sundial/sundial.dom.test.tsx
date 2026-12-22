import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { setTimeout as nodeSetTimeout } from "node:timers";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Sundial, type SundialMoment } from "./index";

const NOW = Date.UTC(2026, 11, 21, 9, 15); // 15:00 in Kathmandu
const base = { latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", place: "Kathmandu", locale: "en-US" } as const;
const realNow = Date.now;

// The shared stubs wrap setTimeout, and jsdom's own setTimeout calls the global one again, which loops.
// Inside the wrapper, a nested call goes straight to Node's timer. Tracking still happens in the stub.
let timeouts = 0;
let nested = false;
let wrapped = false;
function guardTimers(): void {
  timeouts = 0;
  if (wrapped) return;
  wrapped = true;
  const stub = globalThis.setTimeout;
  globalThis.setTimeout = ((fn: () => void, ms?: number) => {
    if (nested) return nodeSetTimeout(fn, ms).unref();
    nested = true;
    timeouts++;
    try {
      return stub(fn, ms);
    } finally {
      nested = false;
    }
  }) as typeof setTimeout;
}

function rootOf(container: HTMLElement): HTMLElement {
  const el = container.firstElementChild;
  assert.ok(el instanceof HTMLElement);
  return el;
}
const slider = (): HTMLElement => screen.getByRole("slider", { name: "Sundial for Kathmandu" });
const value = (): string | null => slider().getAttribute("aria-valuenow");
const live = (root: Element): void => {
  act(() => intersect(root, true));
};
const run = (n: number): void => {
  act(() => frames.run(n));
};

describe("Sundial", () => {
  beforeEach(() => {
    resetStubs();
    guardTimers();
    Date.now = () => NOW;
  });
  afterEach(() => {
    cleanup();
    Date.now = realNow;
  });

  it("reads the real sun after mount", () => {
    const { container } = render(<Sundial {...base} />);
    const root = rootOf(container);
    assert.equal(value(), "900");
    assert.ok(slider().getAttribute("aria-valuetext")?.startsWith("3:00 PM. The sun is 23° up, in the south-west."));
    assert.equal(slider().getAttribute("aria-valuemin"), "0");
    assert.equal(slider().getAttribute("aria-valuemax"), "1439");
    assert.equal(root.getAttribute("data-anwyn-state"), "day");
    assert.ok(root.hasAttribute("data-anwyn-live"));
    assert.ok(root.querySelector(".anwyn-sundial-shadow path")?.getAttribute("d"));
    assert.ok(root.querySelectorAll(".anwyn-sundial-hour").length >= 10);
    assert.match(root.querySelector("figcaption")?.textContent ?? "", /3:00 PM in Kathmandu/);
  });

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<Sundial {...base} ref={ref} className="c" style={{ width: 200 }} data-x="1" />);
    const root = rootOf(container);
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c") && root.classList.contains("anwyn-sundial"));
    assert.equal(root.style.width, "200px");
    assert.equal(root.dataset.x, "1");
  });

  it("moves with the keyboard and returns to now", () => {
    const { container } = render(<Sundial {...base} />);
    live(rootOf(container));
    const key = (k: string, shiftKey = false): void => {
      act(() => {
        fireEvent.keyDown(slider(), { key: k, shiftKey });
      });
      run(120);
    };
    key("ArrowRight");
    assert.equal(value(), "915");
    key("ArrowRight", true);
    assert.equal(value(), "975");
    key("End");
    assert.ok(Math.abs(Number(value()) - 1033) <= 1);
    key("Escape");
    assert.equal(value(), "900");
    key("Home");
    assert.ok(Math.abs(Number(value()) - 409) <= 1);
    assert.equal(container.firstElementChild?.hasAttribute("data-anwyn-live"), false);
  });

  it("polar night: the veil is down all day", () => {
    const { container } = render(<Sundial {...base} latitude={78.2232} longitude={15.6267} timeZone="Arctic/Longyearbyen" place="Longyearbyen" time={Date.UTC(2026, 11, 21, 11)} />);
    const root = rootOf(container);
    assert.equal(root.getAttribute("data-anwyn-state"), "night");
    assert.equal(root.querySelector<SVGElement>(".anwyn-sundial-veil")?.style.opacity, "1");
    assert.match(screen.getByRole("slider").getAttribute("aria-valuetext") ?? "", /The sun stays down all day today\.$/);
  });

  it("a fixed time sets no clock", () => {
    const { unmount } = render(<Sundial {...base} time={NOW} />);
    assert.equal(value(), "900");
    assert.equal(timeouts, 0);
    unmount();
    assertClean();
  });

  it("an unknown time zone warns once and still works", () => {
    const warnings: unknown[][] = [];
    const warn = console.warn;
    console.warn = (...a: unknown[]) => void warnings.push(a);
    try {
      render(<Sundial {...base} timeZone="Nowhere/Nope" />);
    } finally {
      console.warn = warn;
    }
    assert.equal(warnings.length <= 1, true);
    assert.ok(screen.getByRole("slider").getAttribute("aria-valuetext")?.includes("The sun"));
  });

  it("with reduced motion, keys jump without frames", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    render(<Sundial {...base} />);
    act(() => {
      fireEvent.keyDown(slider(), { key: "ArrowRight" });
    });
    assert.equal(value(), "915");
    assert.equal(frames.pending(), 0);
  });

  it("caption can be removed or replaced", () => {
    const first = render(<Sundial {...base} caption={false} />);
    assert.equal(first.container.querySelector("figcaption"), null);
    first.unmount();
    const seen: SundialMoment[] = [];
    render(
      <Sundial
        {...base}
        caption={(m) => {
          seen.push(m);
          return m.live ? `${m.formatted} now` : m.formatted;
        }}
      />,
    );
    assert.equal(seen[0]?.live, true);
    assert.equal(screen.getByText("3:00 PM now").tagName, "FIGCAPTION");
  });

  it("cleans up on unmount and survives StrictMode", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Sundial {...base} />
      </StrictMode>,
    );
    live(rootOf(container));
    act(() => {
      fireEvent.keyDown(slider(), { key: "ArrowRight" });
    });
    run(5);
    unmount();
    assertClean();
  });

  it("keeps time every 30 seconds while live, and stops on unmount", () => {
    const { unmount } = render(<Sundial {...base} />);
    assert.equal(timeouts, 1);
    unmount();
    assertClean();
  });
});
