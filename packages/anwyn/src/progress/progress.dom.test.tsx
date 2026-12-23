import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Progress, Steps } from "./index";

const bar = (): HTMLElement => screen.getByRole("progressbar", { name: "Sending" });
const root = (): HTMLElement => {
  const parent = bar().parentElement;
  assert.ok(parent);
  return parent;
};
const to = (): number =>
  parseFloat((bar().firstElementChild as HTMLElement).style.getPropertyValue("--anwyn-progress-to"));
const run = (count: number): Promise<void> =>
  act(async () => {
    intersect(bar(), true);
    frames.run(count);
    await Promise.resolve();
  });

describe("Progress", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("glides forward, holds on a lower value, closes when done and leaves nothing behind", async () => {
    const ref = createRef<HTMLDivElement>();
    const ui = (value: number, status: "busy" | "done" = "busy") => (
      <StrictMode>
        <Progress ref={ref} className="c" data-x="1" label="Sending" value={value} status={status} />
      </StrictMode>
    );
    const { rerender, unmount } = render(ui(20));
    assert.equal(ref.current?.className, "anwyn-progress c");
    assert.equal(ref.current.dataset.x, "1");
    rerender(ui(60));
    await run(5);
    assert.ok(to() > 20 && to() < 60);
    await run(200);
    assert.equal(to(), 60);
    assert.equal(frames.pending(), 0);
    rerender(ui(40));
    await run(50);
    assert.equal(to(), 60);
    rerender(ui(60, "done"));
    await run(200);
    assert.equal(root().dataset.anwynState, "done");
    assert.equal(bar().getAttribute("aria-valuetext"), "Done");
    unmount();
    assertClean();
  });

  it("has no value while unknown, and stands still with reduced motion", async () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { rerender } = render(<Progress label="Sending" />);
    assert.equal(bar().getAttribute("aria-valuenow"), null);
    await run(2);
    assert.equal(to(), 65);
    rerender(<Progress label="Sending" value={30} />);
    assert.equal(to(), 30);
    assert.equal(frames.pending(), 0);
  });

  it("makes finished steps buttons and keeps the focus", () => {
    const seen: number[] = [];
    const steps = ["Dates", "Room", "Pay"].map((label) => ({ id: label, label }));
    render(<Steps steps={steps} current={2} onStepSelect={(i) => seen.push(i)} />);
    assert.equal(screen.getAllByRole("button").length, 2);
    const button = screen.getByRole("button", { name: "Room, Done" });
    const step = button.parentElement;
    fireEvent.click(button);
    assert.deepEqual(seen, [1]);
    assert.equal(document.activeElement, step);
  });
});
