import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, resetStubs } from "../../test/stubs";
import { ReadingLine } from "./index";

function page() {
  return (
    <>
      <ReadingLine />
      <article>
        <h2>First part</h2>
        <p>Some words here.</p>
        <h3>A detail</h3>
        <h2>Second part</h2>
      </article>
    </>
  );
}

describe("ReadingLine", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("lists the headings in a nav named Contents", () => {
    const { container } = render(page());
    act(() => {
      frames.step();
    });
    const nav = screen.getByRole("navigation", { name: "Contents" });
    assert.equal(nav.querySelectorAll("a").length, 3);
    assert.ok(container.querySelector("h2")?.id);
  });

  it("gives a heading without an id the slug of its text", () => {
    const { container } = render(page());
    act(() => {
      frames.step();
    });
    assert.equal(container.querySelector("h2")?.id, "first-part");
  });

  it("scrolls when a link is clicked", () => {
    render(page());
    act(() => {
      frames.step();
    });
    const scrollTo = mock.method(window, "scrollTo", () => {});
    fireEvent.click(screen.getByRole("link", { name: "Second part" }));
    assert.equal(scrollTo.mock.callCount(), 1);
    scrollTo.mock.restore();
  });

  it("leaves nothing running after unmount", () => {
    const { unmount } = render(page());
    act(() => {
      frames.step();
    });
    unmount();
    assertClean();
  });
});
