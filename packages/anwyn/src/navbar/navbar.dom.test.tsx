import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, intersect, resetStubs, resize } from "../../test/stubs";
import { Navbar, type NavbarItem } from "./index";

const items: NavbarItem[] = [
  { id: "rooms", label: "Rooms", panel: <a href="#loft">The loft</a> },
  { id: "island", label: "Island", panel: <a href="#quiraing">Quiraing</a> },
  { id: "journal", label: "Journal", href: "#journal", current: true },
];
const labels = { open: "Open menu", close: "Close menu" };
const bar = (): HTMLElement => document.querySelector<HTMLElement>(".anwyn-navbar-nav") ?? document.body;
const button = (name: string): HTMLElement =>
  [...bar().querySelectorAll("button")].find((b) => b.textContent === name) ?? document.body;
const expanded = (name: string): string | null => button(name).getAttribute("aria-expanded");
const wait = (ms: number): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, ms)));

describe("Navbar", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props and ref to the header, marks the ground, and leaves nothing behind", () => {
    const ref = createRef<HTMLElement>();
    const { unmount } = render(
      <StrictMode>
        <Navbar ref={ref} className="c" data-x="1" brand="Ashgrove" items={items} labels={labels} hideOnScroll />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-navbar c");
    assert.equal(ref.current.dataset.x, "1");
    const sentinel = document.querySelector(".anwyn-navbar-sentinel") ?? document.body;
    act(() => intersect(sentinel, false));
    assert.ok(ref.current.hasAttribute("data-anwyn-scrolled"));
    unmount();
    assertClean();
  });

  it("turns into the phone menu while the row doesn't fit, and back when it does", () => {
    const { unmount } = render(<Navbar brand="Ashgrove" items={items} labels={labels} end="Book" />);
    const part = (name: string): Element => document.querySelector(`.anwyn-navbar-${name}`) ?? document.body;
    const header = document.querySelector("header") ?? document.body;
    const widen = (width: number): void => act(() => resize(part("row"), width, 68));
    resize(part("brand"), 150, 40);
    resize(part("nav"), 800, 40);
    resize(part("end"), 80, 40);
    widen(900);
    assert.ok(header.hasAttribute("data-anwyn-crowded"));
    widen(1000);
    assert.ok(header.hasAttribute("data-anwyn-crowded"));
    widen(1100);
    assert.ok(!header.hasAttribute("data-anwyn-crowded"));
    unmount();
    assertClean();
  });

  it("opens one panel at a time, and Escape returns the focus", () => {
    render(<Navbar brand="Ashgrove" items={items} labels={labels} />);
    fireEvent.click(button("Rooms"));
    assert.equal(expanded("Rooms"), "true");
    fireEvent.click(button("Island"));
    assert.equal(expanded("Rooms"), "false");
    const link = screen.getByRole("link", { name: "Quiraing" });
    link.focus();
    fireEvent.keyDown(link, { key: "Escape" });
    assert.equal(expanded("Island"), "false");
    assert.ok(document.activeElement === button("Island"));
  });

  it("goes into a panel with ArrowDown, and closes on a press outside or a link inside", () => {
    render(<Navbar brand="Ashgrove" items={items} labels={labels} />);
    fireEvent.keyDown(button("Rooms"), { key: "ArrowDown" });
    assert.equal(document.activeElement?.textContent, "The loft");
    fireEvent.pointerDown(document.body);
    assert.equal(expanded("Rooms"), "false");
    fireEvent.click(button("Rooms"));
    fireEvent.click(screen.getByRole("link", { name: "The loft" }));
    assert.equal(expanded("Rooms"), "false");
  });

  it("waits a moment before opening on hover, and before closing", async () => {
    render(<Navbar brand="Ashgrove" items={items} labels={labels} />);
    fireEvent.pointerOver(button("Rooms"), { pointerType: "mouse" });
    assert.equal(expanded("Rooms"), "false");
    await wait(120);
    assert.equal(expanded("Rooms"), "true");
    fireEvent.click(button("Rooms")); // hovering had only just opened it
    assert.equal(expanded("Rooms"), "true");
    fireEvent.pointerOut(bar(), { pointerType: "mouse", relatedTarget: document.body });
    assert.equal(expanded("Rooms"), "true");
    await wait(220);
    assert.equal(expanded("Rooms"), "false");
  });

  it("locks the page behind the phone menu, and opens panels in place", () => {
    render(<Navbar brand="Ashgrove" items={items} labels={labels} />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    assert.equal(document.documentElement.style.overflow, "hidden");
    const menu = document.querySelector(".anwyn-navbar-menu") ?? document.body;
    const rooms = menu.querySelector("button") ?? document.body;
    fireEvent.click(rooms);
    assert.equal(rooms.getAttribute("aria-expanded"), "true");
    assert.ok(menu.querySelector('a[href="#loft"]'));
    fireEvent.keyDown(rooms, { key: "Escape" });
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.equal(document.documentElement.style.overflow, "");
    assert.ok(document.activeElement === toggle);
  });

  it("makes every link from the one it's given, each with its own address", () => {
    let pressed = 0;
    const more: NavbarItem[] = [...items, { id: "find", label: "Find us", href: "#find" }];
    render(
      <Navbar
        brand="Ashgrove"
        items={more}
        labels={labels}
        render={<a href="#" rel="x" onClick={() => pressed++} />}
      />,
    );
    const links = [...bar().querySelectorAll<HTMLAnchorElement>("a.anwyn-navbar-entry")];
    assert.deepEqual(
      links.map((link) => [link.getAttribute("href"), link.rel]),
      [
        ["#journal", "x"],
        ["#find", "x"],
      ],
    );
    assert.equal(links[0].getAttribute("aria-current"), "page");
    fireEvent.click(links[1]);
    assert.equal(pressed, 1);
    cleanup();
    assertClean();
  });
});
