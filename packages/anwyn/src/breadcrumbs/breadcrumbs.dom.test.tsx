import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, resize } from "../../test/stubs";
import { Breadcrumbs, type BreadcrumbsItem } from "./index";

const items: BreadcrumbsItem[] = ["Home", "Guests", "Winter", "January", "Morag"].map((label) => ({
  label,
  href: `#${label}`,
}));
const crumbs = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-anwyn-crumb]")];
const showing = (): string[] => crumbs().flatMap((el) => (el.hasAttribute("inert") ? [] : [el.textContent]));
const dots = (): HTMLElement => screen.getByRole("button", { name: /more page/ });

/** 100 px a crumb and 40 for the dots, in this much room. */
function room(width: number): void {
  const list = screen.getByRole("list");
  act(() => {
    for (const el of crumbs()) resize(el, 100, 30);
    const more = document.querySelector(".anwyn-crumbs-more");
    if (more) resize(more, 40, 30);
    resize(list, width, 30);
  });
}

describe("Breadcrumbs", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom hides a popover and has no way to show it, and nothing hidden takes the focus.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.removeAttribute("popover");
    };
    HTMLElement.prototype.hidePopover = () => undefined;
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and says which page this is", () => {
    const ref = createRef<HTMLElement>();
    render(
      <StrictMode>
        <Breadcrumbs ref={ref} className="c" data-x="1" label="You are here" items={items} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-crumbs c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("navigation", { name: "You are here" }));
    assert.equal(screen.getByRole("link", { current: "page" }).textContent, "Morag");
  });

  it("folds the middle as its room shrinks, and unfolds it again", () => {
    render(<Breadcrumbs items={items} />);
    room(500);
    assert.equal(showing().length, 5);
    room(499);
    assert.deepEqual(showing(), ["Home", "Winter", "January", "Morag"]);
    room(250);
    assert.deepEqual(showing(), ["Home", "Morag"]);
    assert.ok(screen.getByRole("button", { name: "3 more pages" }));
    room(500);
    assert.equal(showing().length, 5);
  });

  it("has a menu of what's folded, by key", () => {
    render(<Breadcrumbs items={items} />);
    room(250);
    dots().focus();
    fireEvent.keyDown(dots(), { key: "ArrowDown" });
    assert.equal(document.activeElement?.textContent, "Guests");
    assert.equal(document.activeElement.getAttribute("href"), "#Guests");
    fireEvent.keyDown(document.activeElement, { key: "ArrowUp" });
    assert.equal(document.activeElement.textContent, "January");
    fireEvent.keyDown(document.activeElement, { key: "w" });
    assert.equal(document.activeElement.textContent, "Winter");
    fireEvent.keyDown(document.activeElement, { key: "Escape" });
    assert.ok(document.activeElement === dots());
    assert.equal(dots().getAttribute("aria-expanded"), "false");
  });

  it("calls onSelect from the line and from the menu, and only offers what goes somewhere", () => {
    const seen: string[] = [];
    const own = ["Home", "Guests", "Words", "Morag"].map((label) => ({
      label,
      onSelect: label === "Words" ? undefined : () => seen.push(label),
    }));
    render(<Breadcrumbs items={own} />);
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    room(250);
    fireEvent.click(dots());
    const row = (name: string): HTMLElement => screen.getByRole("menuitem", { name });
    fireEvent.click(row("Words"));
    assert.equal(row("Words").getAttribute("aria-disabled"), "true");
    fireEvent.click(row("Guests"));
    assert.deepEqual(seen, ["Home", "Guests"]);
    assert.equal(dots().getAttribute("aria-expanded"), "false");
  });

  it("takes the focus along when what has it folds, and when the dots go", () => {
    render(<Breadcrumbs items={items} />);
    room(500);
    screen.getByRole("link", { name: "Guests" }).focus();
    room(400);
    assert.ok(document.activeElement === dots());
    room(500);
    assert.equal(document.activeElement.textContent, "Guests");
  });

  it("closes on a press outside, and leaves nothing behind", async () => {
    const { unmount } = render(<Breadcrumbs items={items} />);
    room(250);
    fireEvent.click(dots());
    assert.equal(dots().getAttribute("aria-expanded"), "true");
    fireEvent.pointerDown(document.body);
    assert.equal(dots().getAttribute("aria-expanded"), "false");
    fireEvent.click(dots());
    unmount();
    // jsdom answers a change of focus with a timer of its own.
    await new Promise((done) => setTimeout(done, 20));
    assertClean();
  });
});
