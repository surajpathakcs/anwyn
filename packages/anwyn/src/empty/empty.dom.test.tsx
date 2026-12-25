import assert from "node:assert/strict";
import { afterEach, it, mock } from "node:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { Empty } from "./index";

afterEach(cleanup);

it("tells screen readers only when live, and again when the words change", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const ref = createRef<HTMLDivElement>();
  const view = render(
    <StrictMode>
      <Empty ref={ref} className="x" title="Nothing for loft" live />
    </StrictMode>,
  );
  assert.equal(ref.current?.className, "anwyn-empty x");
  assert.equal(screen.getByRole("status").textContent, "");
  act(() => mock.timers.tick(100));
  assert.match(screen.getByRole("status").textContent, /Nothing for loft/);
  view.rerender(
    <StrictMode>
      <Empty title="Nothing for attic" live />
    </StrictMode>,
  );
  assert.match(screen.getByRole("status").textContent, /attic/);
  mock.timers.reset();
});

it("takes a drawing by name, one of your own, or none", () => {
  const view = render(<Empty title="t" picture="chart" />);
  assert.ok(view.container.querySelector("svg"));
  view.rerender(<Empty title="t" picture={<img alt="" src="/a.png" />} />);
  assert.ok(view.container.querySelector("img"));
  view.rerender(<Empty title="t" picture={null} />);
  assert.equal(view.container.querySelector(".anwyn-empty-picture"), null);
});
