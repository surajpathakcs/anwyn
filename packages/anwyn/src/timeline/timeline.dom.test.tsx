import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Timeline, type TimelineItem } from "./index";

const items: TimelineItem[] = [
  { id: "a", year: "2023", title: "One", detail: "More of one" },
  { id: "b", year: "2023", title: "Two", detail: "More of two" },
  { id: "c", year: "2019", title: "Three" },
];
const more = (name: string): HTMLElement => screen.getByRole("button", { name: new RegExp(`(More|Less) ${name}`) });
const all = (name: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`.anwyn-timeline-${name}`)];
const at = (el: Element, top: () => number, height: number): void => {
  el.getBoundingClientRect = () => ({ top: top(), height }) as DOMRect;
};

describe("Timeline", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("groups neighbouring years and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Timeline ref={ref} className="c" data-x="1" label="Work" items={items} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-timeline c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(all("group").length, 2);
    assert.deepEqual(
      all("year").map((year) => year.textContent),
      ["2023", "2019"],
    );
    assert.ok(screen.getByRole("list", { name: "Work" }));
  });

  it("draws no line under one item and no column without years", () => {
    render(<Timeline items={[{ id: "a", title: "Alone" }]} />);
    assert.equal(all("line").length, 0);
    assert.equal(all("column").length, 0);
  });

  it("opens details by itself, or only as told", () => {
    const seen: string[][] = [];
    const { rerender } = render(<Timeline items={items} onOpenChange={(ids) => seen.push(ids)} />);
    fireEvent.click(more("One"));
    fireEvent.click(more("Two"));
    fireEvent.click(more("One"));
    assert.deepEqual(seen, [["a"], ["a", "b"], ["b"]]);
    assert.equal(more("Two").getAttribute("aria-expanded"), "true");
    assert.equal(more("One").textContent, "More");

    rerender(<Timeline items={items} open={["a"]} />);
    fireEvent.click(more("Two"));
    assert.equal(more("One").getAttribute("aria-expanded"), "true");
    assert.equal(more("Two").getAttribute("aria-expanded"), "false");
    const detail = document.getElementById(more("Two").getAttribute("aria-controls") ?? "");
    assert.ok(detail?.hasAttribute("inert"));
  });

  it("inks as the page scrolls, only while in view, and leaves nothing behind", () => {
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 9000 });
    const { unmount } = render(
      <StrictMode>
        <Timeline items={items} />
      </StrictMode>,
    );
    const root = document.querySelector(".anwyn-timeline");
    assert.ok(root);
    let top = 1000;
    at(root, () => top, 900);
    all("entry").forEach((entry, i) => at(entry, () => top + i * 300, 300));
    all("group").forEach((group, i) => at(group, () => top + i * 600, 300));
    assert.equal(frames.pending(), 0);
    all("mark").forEach((mark, i) => at(mark, () => top + i * 300, 0));
    act(() => {
      resize(root, 600, 900);
      intersect(root, true);
      frames.step();
    });
    top = window.innerHeight * 0.6 - 450;
    act(() => {
      window.dispatchEvent(new window.Event("scroll"));
      frames.step();
    });
    const inked = (): number => all("entry").filter((entry) => entry.hasAttribute("data-inked")).length;
    assert.equal(inked(), 2);
    assert.equal(all("entry")[1].hasAttribute("data-current"), true);
    assert.equal(all("line")[0].style.getPropertyValue("--anwyn-timeline-ink"), "0.5000");
    act(() => {
      intersect(root, false);
    });
    unmount();
    assertClean();
  });

  it("works the same under reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    render(<Timeline items={items} />);
    fireEvent.click(more("One"));
    assert.equal(more("One").getAttribute("aria-expanded"), "true");
  });
});
