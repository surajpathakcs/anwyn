import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Activity, type ActivityDay, type ActivityProps } from "./index";

const days = [
  { date: "2026-03-03", count: 1 },
  { date: "2026-03-04", count: 4 },
];
const describeDay = ({ date, count }: ActivityDay): string => `${count} walks ${date}`;
const mount = (props: Partial<ActivityProps> = {}) =>
  render(
    <StrictMode>
      <Activity days={days} label="Walks" describe={describeDay} to="2026-12-31" locale="en-GB" {...props} />
    </StrictMode>,
  );
const root = (): HTMLElement => screen.getByRole("group", { name: "Walks" });
const day = (date: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(`[data-anwyn-day="${date}"]`);
  assert.ok(found);
  return found;
};
const focused = (): string | undefined => (document.activeElement as HTMLElement).dataset.anwynDay;
const key = (name: string): void => void fireEvent.keyDown(document.activeElement as HTMLElement, { key: name });
const tip = (): HTMLElement => {
  const found = document.querySelector<HTMLElement>(".anwyn-activity-tip");
  assert.ok(found);
  return found;
};

describe("Activity", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("gives the root what it is given", () => {
    const ref = createRef<HTMLDivElement>();
    mount({ ref, className: "mine", id: "walks", style: { color: "red" } });
    assert.ok(ref.current === root());
    assert.ok(root().classList.contains("mine"));
    assert.equal(root().id, "walks");
    assert.equal(root().style.color, "red");
  });

  it("is a grid with named days that can be read but not pressed", () => {
    mount();
    assert.ok(screen.getByRole("grid", { name: "Walks" }));
    const cell = day("2026-03-04");
    assert.equal(cell.tagName, "TD");
    assert.equal(cell.getAttribute("aria-label"), "4 walks 2026-03-04");
    assert.equal(screen.queryAllByRole("button", { name: /walks/ }).length, 0);
    assert.equal(document.querySelectorAll('[data-anwyn-day][tabindex="0"]').length, 1);
    assert.match(root().textContent, /5 in all\. Longest run 2 days\. Best day: 4 walks 2026-03-04/);
  });

  it("moves by day down and by week across", () => {
    mount();
    act(() => day("2026-12-31").focus());
    key("ArrowLeft");
    assert.equal(focused(), "2026-12-24");
    key("ArrowUp");
    assert.equal(focused(), "2026-12-23");
    key("ArrowRight");
    assert.equal(focused(), "2026-12-30");
    key("ArrowRight");
    assert.equal(focused(), "2026-12-31");
    assert.equal(document.querySelectorAll('[data-anwyn-day][tabindex="0"]').length, 1);
  });

  it("labels the day that has the focus, until Escape", () => {
    mount();
    act(() => day("2026-03-04").focus());
    assert.equal(tip().textContent, "4 walks 2026-03-04");
    assert.ok(day("2026-03-04").hasAttribute("data-anwyn-on"));
    assert.equal(document.querySelectorAll("[data-anwyn-lit]").length, 2);
    key("Escape");
    assert.ok(!tip().dataset.anwynOn);
    assert.equal(document.querySelectorAll("[data-anwyn-on], [data-anwyn-lit]").length, 0);
  });

  it("presses buttons and follows links", () => {
    const seen: ActivityDay[] = [];
    mount({ onSelect: (d) => seen.push(d) });
    fireEvent.click(screen.getByRole("button", { name: "4 walks 2026-03-04" }));
    assert.deepEqual(seen, [{ date: "2026-03-04", count: 4 }]);
    cleanup();
    mount({ href: (d) => `/walks/${d.date}` });
    assert.equal(screen.getByRole("link", { name: "1 walks 2026-03-03" }).getAttribute("href"), "/walks/2026-03-03");
  });

  it("waits to be seen, then comes in once", async () => {
    mount();
    assert.equal(root().dataset.anwynState, "waiting");
    act(() => intersect(root(), true));
    assert.equal(root().dataset.anwynState, "tide");
    await new Promise((done) => setTimeout(done, 1000));
    assert.equal(root().dataset.anwynState, "ready");
  });

  it("is still when motion is unwelcome, and asks for no frames", () => {
    setMedia(REDUCED_MOTION, true);
    mount();
    assert.equal(root().dataset.anwynState, "still");
    assert.equal(frames.pending(), 0);
  });

  it("leaves nothing behind", () => {
    const view = mount();
    act(() => intersect(root(), true));
    act(() => day("2026-03-04").focus());
    view.unmount();
    assertClean();
  });

  it("is an empty root with no days", () => {
    render(<Activity days={[]} label="Walks" />);
    assert.equal(root().childElementCount, 0);
  });
});
