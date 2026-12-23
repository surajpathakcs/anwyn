import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
});
