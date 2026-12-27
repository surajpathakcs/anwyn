import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Sidebar, type SidebarGroup } from "./index";

const groups: SidebarGroup[] = [
  {
    items: [
      { id: "today", label: "Today", href: "#today" },
      {
        id: "book",
        label: "Bookings",
        items: [{ id: "in", label: "Arrivals", href: "#in", current: true }],
      },
      { id: "rooms", label: "Rooms", items: [{ id: "loft", label: "Loft", href: "#loft" }] },
    ],
  },
];
const button = (name: RegExp): HTMLElement => screen.getByRole("button", { name });
const column = (): HTMLElement => document.querySelector<HTMLElement>(".anwyn-sidebar-column") ?? document.body;
const chord = (target: Element | Window = window): void => {
  fireEvent.keyDown(target, { key: "b", ctrlKey: true });
};

describe("Sidebar", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    localStorage.clear();
    // jsdom has neither of these.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    // And it keeps a popover hidden, so showing one takes the attribute off.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.removeAttribute("popover");
    };
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Sidebar ref={ref} className="c" data-x="1" groups={groups} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-sidebar c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("navigation", { name: "Main" }));
    unmount();
    assertClean();
  });

  it("starts with the current item's folder open, and opens others in place", () => {
    render(<Sidebar groups={groups} />);
    assert.equal(button(/Bookings/).getAttribute("aria-expanded"), "true");
    assert.equal(button(/Rooms/).getAttribute("aria-expanded"), "false");
    fireEvent.click(button(/Rooms/));
    assert.equal(button(/Rooms/).getAttribute("aria-expanded"), "true");
  });

  it("folds with Ctrl+B, not while typing, and remembers", () => {
    const heard: boolean[] = [];
    render(
      <>
        <input aria-label="Find" />
        <Sidebar groups={groups} remember="side" onCollapsedChange={(folded) => heard.push(folded)} />
      </>,
    );
    chord(screen.getByRole("textbox"));
    assert.deepEqual(heard, []);
    chord();
    assert.ok(column().hasAttribute("data-anwyn-folded"));
    assert.equal(localStorage.getItem("side"), "1");
    assert.deepEqual(heard, [true]);
    assert.ok(button(/Bookings, holds the current page/));
  });

  it("starts as it was left", () => {
    localStorage.setItem("side", "1");
    render(<Sidebar groups={groups} remember="side" />);
    assert.ok(column().hasAttribute("data-anwyn-folded"));
  });

  it("folded, a folder opens a card, and Escape closes it and returns the focus", () => {
    render(<Sidebar groups={groups} defaultCollapsed />);
    const rooms = button(/Rooms/);
    fireEvent.click(rooms);
    const card = document.querySelector('.anwyn-sidebar-card[aria-label="Rooms"]') ?? document.body;
    assert.equal(card.getAttribute("role"), "group");
    assert.equal(rooms.getAttribute("aria-expanded"), "true");
    assert.equal(document.activeElement?.textContent, "Loft");
    act(() => {
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    });
    assert.ok(!card.isConnected);
    assert.ok(document.activeElement === rooms);
  });

  it("folded, a scroll while the mouse comes to rest only makes the card wait, and a later one closes it", async () => {
    render(<Sidebar groups={groups} defaultCollapsed />);
    const scroller = document.querySelector(".anwyn-sidebar-scroll") ?? document.body;
    fireEvent.pointerOver(button(/Rooms/), { pointerType: "mouse" });
    fireEvent.scroll(scroller);
    const card = await screen.findByRole("group", { name: "Rooms" });
    fireEvent.scroll(scroller);
    assert.ok(!card.isConnected);
  });

  it("in a small window is a drawer, which closes on Escape or a choice", async () => {
    setMedia("(width < 48em)", true);
    const heard: boolean[] = [];
    let chosen = 0;
    const withChoice = [{ items: [{ id: "a", label: "Guests", onSelect: () => chosen++ }] }];
    const { unmount } = render(<Sidebar groups={withChoice} onOpenChange={(open) => heard.push(open)} />);
    const toggle = button(/Open menu/);
    fireEvent.click(toggle); // not focused, as in Safari on a Mac
    const drawer = screen.getByRole("dialog", { name: "Main" });
    assert.equal(document.documentElement.style.overflow, "hidden");
    await act(async () => {
      fireEvent.keyDown(drawer, { key: "Escape" });
      await Promise.resolve();
    });
    assert.equal(screen.queryByRole("dialog"), null);
    assert.equal(document.documentElement.style.overflow, "");
    assert.ok(document.activeElement === toggle);
    fireEvent.click(toggle);
    const inside = screen.getByRole("dialog").querySelector(".anwyn-sidebar-row") ?? document.body;
    await act(async () => {
      fireEvent.click(inside);
      await Promise.resolve();
    });
    assert.equal(chosen, 1);
    assert.deepEqual(heard, [true, false, true, false]);
    unmount();
    // jsdom puts its own frame timer on the window when the focus moves.
    await act(() => new Promise<void>((done) => setTimeout(done, 40)));
    assertClean();
  });

  it("renders with nothing in it", () => {
    render(<Sidebar groups={[]} />);
    assert.ok(screen.getByRole("navigation"));
  });
});
