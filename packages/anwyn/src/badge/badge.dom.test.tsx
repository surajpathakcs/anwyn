import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Badge } from "./index";

const names = (): (string | null)[] =>
  [...document.querySelectorAll(".anwyn-badge")].map((el) => el.querySelector(".anwyn-badge-words")?.textContent ?? "");

function Chips({ byPlace = false }: { byPlace?: boolean }): ReactNode {
  const [chips, setChips] = useState(["Bath", "Bed", "View"]);
  return (
    <>
      {chips.map((chip, i) => (
        <Badge key={byPlace ? i : chip} onRemove={() => setChips((now) => now.filter((other) => other !== chip))}>
          {chip}
        </Badge>
      ))}
      <a href="#next">Next</a>
    </>
  );
}

describe("Badge", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props and ref to the root, and shows a count alone", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Badge ref={ref} className="c" data-x="1" count={0} />);
    assert.equal(ref.current?.className, "anwyn-badge c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.textContent, "0");
    cleanup();
    render(
      <Badge ref={ref} count={10} max={9}>
        Notes
      </Badge>,
    );
    assert.equal(ref.current.textContent, "Notes 9+");
  });

  it("rolls the old words out, unheard, and takes them away", async () => {
    const page = (says: string): ReactNode => (
      <StrictMode>
        <Badge>
          <b id="held">{says}</b>
        </Badge>
      </StrictMode>
    );
    const { rerender, unmount } = render(page("Held"));
    const was = document.querySelector(".anwyn-badge-was");
    rerender(page("Held"));
    assert.equal(was?.childElementCount, 0);
    rerender(page("Paid"));
    assert.equal(was.textContent, "Held");
    assert.equal(was.getAttribute("aria-hidden"), "true");
    assert.ok(was.querySelector("[id]") === null, "an id is on one element only");
    await waitFor(() => assert.equal(was.childElementCount, 0));
    assert.deepEqual(names(), ["Paid"]);
    unmount();
    assertClean();
  });

  it("shows the newest at once while changes come fast, and rolls again when it's calm", () => {
    const now = performance.now.bind(performance);
    let at = 1000;
    performance.now = () => at;
    const leaving = (): number => document.querySelector(".anwyn-badge-was")?.childElementCount ?? -1;
    try {
      const { rerender } = render(<Badge>1</Badge>);
      rerender(<Badge>2</Badge>);
      assert.equal(leaving(), 1);
      for (const says of ["3", "4", "5"]) {
        at += 100;
        rerender(<Badge>{says}</Badge>);
        assert.equal(leaving(), 0);
      }
      at += 500;
      rerender(<Badge>6</Badge>);
      assert.equal(leaving(), 1);
    } finally {
      performance.now = now;
    }
  });

  it("changes at once with reduced motion", () => {
    setMedia(REDUCED_MOTION, true);
    const { rerender } = render(<Badge>Held</Badge>);
    rerender(<Badge>Paid</Badge>);
    assert.equal(document.querySelector(".anwyn-badge-was")?.childElementCount, 0);
  });

  it("is a live region only when asked", () => {
    const { rerender } = render(<Badge>Held</Badge>);
    assert.ok(screen.queryByRole("status") === null);
    rerender(<Badge announce>Held</Badge>);
    assert.equal(screen.getByRole("status").textContent, "Held");
  });

  it("goes by press or by key, and hands the focus to the next one, or the one before", async () => {
    render(<Chips />);
    const button = (name: string): HTMLElement => screen.getByRole("button", { name });
    const bed = button("Remove Bed");
    bed.focus();
    fireEvent.keyDown(bed, { key: "Backspace" });
    fireEvent.keyDown(document.activeElement ?? bed, { key: "Backspace", repeat: true });
    assert.ok(document.activeElement === button("Remove View"));
    await waitFor(() => assert.deepEqual(names(), ["Bath", "View"]));
    fireEvent.keyDown(button("Remove View"), { key: "Delete" });
    assert.ok(document.activeElement === button("Remove Bath"));
    await waitFor(() => assert.deepEqual(names(), ["Bath"]));
    fireEvent.click(button("Remove Bath"));
    assert.ok(document.activeElement === screen.getByRole("link"));
    await waitFor(() => assert.deepEqual(names(), []));
    // jsdom has a timer of its own, one frame long, after an element is removed. One of ours would be 600ms.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    assertClean();
  });

  it("is there at once for the next words, in a list whose keys are places", async () => {
    render(<Chips byPlace />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Bath" }));
    await waitFor(() => assert.deepEqual(names(), ["Bed", "View"]));
    assert.ok(document.querySelector("[data-anwyn-leaving]") === null);
  });

  it("opens again if the app keeps it, and isn't asked for twice", async () => {
    setMedia(REDUCED_MOTION, true);
    let asked = 0;
    const { unmount } = render(
      <Badge onRemove={() => asked++} removeLabel="Take off the bath">
        Bath
      </Badge>,
    );
    const button = screen.getByRole("button", { name: "Take off the bath" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => assert.equal(asked, 1));
    assert.ok(document.querySelector("[data-anwyn-leaving]"));
    await waitFor(() => assert.ok(document.querySelector("[data-anwyn-leaving]") === null), { timeout: 3000 });
    fireEvent.click(button);
    await act(async () => Promise.resolve());
    unmount();
    assertClean();
  });
});
