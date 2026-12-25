import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize } from "../../test/stubs";
import { Globe } from "./index";

const places = [
  { id: "a", at: [57, -6], label: "Skye", content: <a href="#x">Four rooms</a> },
  { id: "b", at: [27.7, 85.3], label: "Kathmandu", content: "12 guests" },
] as const;
const noon = new Date(Date.UTC(2026, 5, 21, 12));

/** Puts it on the page at a size, as a browser would. */
const seen = (root: HTMLElement): void => {
  const part = (name: string): Element => root.querySelector(name) ?? root;
  act(() => {
    resize(part(".anwyn-globe-canvas"), 400, 400);
    resize(part(".anwyn-globe-tags"), 400, 400);
    intersect(part(".anwyn-globe-stage"), true);
    frames.run(3);
  });
};
const button = (name: RegExp): HTMLElement => screen.getByRole("button", { name });
const facing = (): number => Number(screen.getByRole("slider").getAttribute("aria-valuenow"));

describe("Globe", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes native props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Globe ref={ref} label="Guests" className="c" id="g" style={{ color: "red" }} />);
    const root = screen.getByRole("group", { name: "Guests" });
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c") && root.id === "g" && root.style.color === "red");
  });

  it("chooses by name, turns to it, says so once, and lets go when pressed again or on Escape", () => {
    const said: (string | null)[] = [];
    const { container } = render(
      <Globe label="x" places={places} sun={noon} defaultSelected="a" onSelectedChange={(id) => said.push(id)} />,
    );
    seen(container.firstElementChild as HTMLElement);
    fireEvent.click(button(/Kathmandu/));
    act(() => frames.run(400));
    assert.ok(Math.abs(facing() - 85) <= 1, String(facing()));
    assert.ok(screen.getByText("12 guests"));
    fireEvent.click(button(/Kathmandu/));
    fireEvent.click(button(/Skye/));
    screen.getByRole("link").focus();
    fireEvent.keyDown(screen.getByRole("link"), { key: "Escape" });
    assert.deepEqual(said, ["b", null, "a", null]);
    assert.equal(document.activeElement, button(/Skye/), "the focus doesn't fall to the page");
  });

  it("shows only what the app says when it keeps the choice", () => {
    render(<Globe label="x" places={places} selected="a" />);
    fireEvent.click(button(/Kathmandu/));
    assert.equal(button(/Skye/).getAttribute("aria-pressed"), "true");
    assert.equal(button(/Kathmandu/).getAttribute("aria-pressed"), "false");
  });

  it("turns with the arrow keys", () => {
    const { container } = render(<Globe label="x" places={places} defaultSelected="a" />);
    seen(container.firstElementChild as HTMLElement);
    const before = facing();
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    act(() => frames.run(400));
    assert.equal(facing(), before + 15);
  });

  it("says the light at each place in words, in the app's own if it has them", () => {
    render(<Globe label="x" places={places} sun={noon} labels={{ light: (light) => `[${light}]` }} />);
    assert.ok(button(/Skye.*\[day\]/));
    assert.ok(button(/Kathmandu.*\[day\]/));
  });

  it("stands places that change, go, or are nowhere, and routes to nowhere", () => {
    const routes = [
      { from: "a", to: "gone" },
      { from: "a", to: "a" },
      { from: "b", to: "a" },
    ];
    const { container, rerender } = render(
      <Globe label="x" places={places} routes={routes} defaultSelected="gone" sun={noon} />,
    );
    seen(container.firstElementChild as HTMLElement);
    assert.equal(screen.getAllByText(/^From /).length, 1);
    rerender(<Globe label="x" places={places.slice(1)} routes={routes} sun={noon} />);
    act(() => frames.run(3));
    rerender(<Globe label="x" sun={false} />);
    act(() => frames.run(3));
    assert.equal(screen.queryAllByRole("button").length, 0);
  });

  it("without WebGL keeps the still picture and rests", () => {
    const { container } = render(<Globe label="x" places={places} sun={noon} />);
    const root = container.firstElementChild as HTMLElement;
    seen(root);
    act(() => frames.run(400));
    assert.equal(root.querySelector<HTMLElement>(".anwyn-globe-stage")?.dataset.anwynState, "still");
    assert.match(root.querySelector("img")?.src ?? "", /^data:image/);
    assert.equal(frames.pending(), 0);
  });

  it("leaves nothing behind", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Globe label="x" places={places} turn />
      </StrictMode>,
    );
    seen(container.firstElementChild as HTMLElement);
    unmount();
    assertClean();
  });
});
