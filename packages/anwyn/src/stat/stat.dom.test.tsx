import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { cleanup, render } from "@testing-library/react";
import { createRef } from "react";
import { Stat } from "./index";

afterEach(cleanup);

const strips = (el: Element) =>
  [...el.querySelectorAll<HTMLElement>(".anwyn-stat-digit")].map((d) => d.style.getPropertyValue("--d")).join("");

it("keeps the strip of each place as the figure grows", () => {
  const ref = createRef<HTMLDivElement>();
  const view = render(<Stat ref={ref} className="x" label="Guests" value={99} />);
  assert.equal(ref.current?.className, "anwyn-stat x");
  const ones = view.container.querySelectorAll(".anwyn-stat-digit")[1];
  view.rerender(<Stat label="Guests" value={1204} />);
  const after = view.container.querySelectorAll(".anwyn-stat-digit");
  assert.equal(after[after.length - 1], ones);
  assert.equal(strips(view.container), "1204");
});

it("says better or worse to those who can't see the colour, in the words given", () => {
  const view = render(<Stat label="Cancelled" value={3} was={2} better="down" labels={{ up: "Rose" }} />);
  assert.match(view.container.textContent, /Rose 50%, worse was 2/);
  view.rerender(<Stat label="Cancelled" value={2} was={2} better="down" />);
  assert.match(view.container.textContent, /No change/);
  assert.doesNotMatch(view.container.textContent, /was|worse/);
});

it("shows a dash for what isn't a number", () => {
  const view = render(<Stat label="x" value={Number.NaN} was={1} />);
  assert.match(view.container.textContent, /—/);
  assert.equal(view.container.querySelector(".anwyn-stat-story"), null);
});
