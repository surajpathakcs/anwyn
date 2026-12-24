import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { RangeSlider, Slider } from "./index";

describe("Slider", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("changes and commits through its real input, and leaves nothing behind", () => {
    const seen: string[] = [];
    const { unmount } = render(
      <StrictMode>
        <Slider
          label="Warmth"
          onValueChange={(v) => seen.push(`change ${v}`)}
          onValueCommit={(v) => seen.push(`commit ${v}`)}
        />
      </StrictMode>,
    );
    const input = screen.getByRole("slider", { name: "Warmth" });
    fireEvent.change(input, { target: { value: "30" } });
    fireEvent.keyUp(input, { key: "ArrowRight" });
    fireEvent.blur(input);
    assert.deepEqual(seen, ["change 30", "commit 30"]);
    unmount();
    assertClean();
  });

  it("keeps the gap between two, and sends both in a form", () => {
    const { container } = render(
      <form>
        <RangeSlider label="Price" name="price" minGap={10} defaultValue={[20, 60]} />
      </form>,
    );
    fireEvent.change(screen.getByRole("slider", { name: "Price, lowest" }), { target: { value: "90" } });
    const form = container.querySelector("form");
    assert.ok(form);
    assert.deepEqual(new FormData(form).getAll("price"), ["50", "60"]);
  });

  it("does not report a value the app changed as let go", () => {
    const seen: number[] = [];
    const commit = (v: number): number => seen.push(v);
    const view = render(<Slider label="Warmth" value={10} onValueCommit={commit} />);
    view.rerender(<Slider label="Warmth" value={40} onValueCommit={commit} />);
    fireEvent.blur(screen.getByRole("slider"));
    assert.deepEqual(seen, []);
  });

  it("keeps a gap that falls between steps", () => {
    render(<RangeSlider label="Price" step={10} minGap={15} defaultValue={[20, 60]} />);
    const low = screen.getByRole<HTMLInputElement>("slider", { name: "Price, lowest" });
    fireEvent.change(low, { target: { value: "90" } });
    assert.equal(low.value, "40");
  });

  it("tells its form of a drag as a native range does", () => {
    const { container } = render(
      <form>
        <Slider label="Warmth" name="warmth" />
      </form>,
    );
    const lane = container.querySelector(".anwyn-slider-lane");
    const rail = container.querySelector(".anwyn-slider-rail");
    assert.ok(lane && rail);
    lane.getBoundingClientRect = () => new DOMRect(0, 0, 100, 10);
    const moves = hear("input");
    const ends = hear("change");
    fireEvent.pointerDown(rail, { pointerId: 1, button: 0, clientX: 20 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40.1 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 40 });
    assert.deepEqual(moves, ["warmth=20", "warmth=40"]);
    assert.deepEqual(ends, ["warmth=40"]);
  });
});
