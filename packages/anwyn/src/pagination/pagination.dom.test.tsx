import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, resize, setMedia } from "../../test/stubs";
import { Pagination } from "./index";

const current = (): string | null | undefined => document.querySelector('[aria-current="page"]')?.textContent;
const button = (name: string): HTMLElement => screen.getByRole("button", { name });
const gaps = (): HTMLInputElement[] => [...document.querySelectorAll<HTMLInputElement>(".anwyn-pages-gap")];
const type = (field: HTMLElement, text: string): void => {
  field.focus();
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyDown(field, { key: "Enter" });
};

/** Does it, and lets the promise be heard. */
const settle = (run: () => void): Promise<void> =>
  act(async () => {
    run();
    await Promise.resolve();
  });

describe("Pagination", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props and ref to the root, and works in StrictMode", () => {
    const ref = createRef<HTMLElement>();
    render(
      <StrictMode>
        <Pagination ref={ref} className="c" data-x="1" label="Guests" pages={40} style={{ color: "red" }} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-pages c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.style.color, "red");
    assert.ok(screen.getByRole("navigation", { name: "Guests" }));
  });

  it("goes on, back and to a page, always with as many cells", () => {
    const seen: number[] = [];
    render(<Pagination pages={40} onPageChange={(page) => void seen.push(page)} />);
    const cells = (): number => document.querySelectorAll("li").length;
    const was = cells();
    for (let i = 0; i < 6; i++) fireEvent.click(button("Next page"));
    assert.equal(current(), "7");
    assert.equal(cells(), was);
    assert.equal(screen.getByRole("status").textContent, "Page 7 of 40");
    fireEvent.click(button("Page 8"));
    fireEvent.click(button("Previous page"));
    fireEvent.click(button("Page 7")); // already there
    assert.deepEqual(seen, [2, 3, 4, 5, 6, 7, 8, 7]);
  });

  it("stops at the ends and keeps the focus there", () => {
    render(<Pagination pages={2} />);
    const next = button("Next page");
    next.focus();
    fireEvent.click(next);
    fireEvent.click(next);
    assert.equal(current(), "2");
    assert.equal(next.getAttribute("aria-disabled"), "true");
    assert.ok(document.activeElement === next);
  });

  it("takes a page typed in a gap, and moves the focus to it", () => {
    render(<Pagination pages={40} />);
    const [gap] = gaps();
    assert.equal(gap.getAttribute("aria-label"), "Go to a page, 6 to 39");
    type(gap, "ten");
    assert.equal(current(), "1");
    type(gap, "17");
    assert.equal(current(), "17");
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Page 17");
    type(gaps()[1], "999");
    assert.equal(current(), "40");
  });

  it("stays where page says", () => {
    const { rerender } = render(<Pagination pages={40} page={5} />);
    fireEvent.click(button("Next page"));
    assert.equal(current(), "5");
    button("Page 4").focus();
    rerender(<Pagination pages={40} page={30} />);
    assert.equal(current(), "30");
    assert.equal(document.activeElement?.textContent, "30", "the page that had the focus is gone");
  });

  it("marks the page on its way, and goes back when it fails", async () => {
    const waiting: { page: number; done: () => void; fail: () => void }[] = [];
    const load = (page: number): Promise<void> =>
      new Promise((done, fail) => waiting.push({ page, done, fail: () => fail(new Error("no")) }));
    render(<Pagination pages={40} onPageChange={load} />);
    const nav = screen.getByRole("navigation");
    fireEvent.click(button("Next page"));
    assert.equal(current(), "2");
    assert.equal(nav.getAttribute("aria-busy"), "true");
    await settle(waiting[0].done);
    assert.equal(nav.getAttribute("aria-busy"), null);
    fireEvent.click(button("Next page"));
    fireEvent.click(button("Next page"));
    await settle(waiting[1].fail); // no longer the one that counts
    assert.equal(current(), "4");
    await settle(waiting[2].fail);
    assert.equal(current(), "2");
    assert.equal(screen.getByRole("status").textContent, "Page 4 didn't load");
  });

  it("lets a new page from outside win over one on its way", async () => {
    let fail = (): void => undefined;
    const load = (): Promise<void> => new Promise((_, no) => (fail = () => no(new Error("no"))));
    const { rerender } = render(<Pagination pages={40} page={1} onPageChange={load} />);
    fireEvent.click(button("Next page"));
    assert.equal(current(), "2");
    rerender(<Pagination pages={40} page={9} onPageChange={load} />);
    assert.equal(current(), "9");
    assert.equal(screen.getByRole("navigation").getAttribute("aria-busy"), null);
    await settle(fail);
    assert.equal(current(), "9");
    assert.equal(screen.getByRole("status").textContent, "", "nobody waits for page 2 any more");
  });

  it("stays on the last one asked for while earlier ones arrive outside", () => {
    const load = (): Promise<void> => new Promise(() => undefined);
    const { rerender } = render(<Pagination pages={40} page={1} onPageChange={load} />);
    for (let i = 0; i < 3; i++) fireEvent.click(button("Next page"));
    rerender(<Pagination pages={40} page={2} onPageChange={load} />);
    assert.equal(current(), "4");
  });

  it("says only a page that's shown", () => {
    const { rerender } = render(<Pagination pages={40} page={1} onPageChange={() => undefined} />);
    fireEvent.click(button("Page 3"));
    assert.equal(current(), "1");
    assert.equal(screen.getByRole("status").textContent, "");
    rerender(<Pagination pages={40} page={3} onPageChange={() => undefined} />);
    assert.equal(screen.getByRole("status").textContent, "Page 3 of 40");
  });

  it("goes back to the last page that loaded", async () => {
    const waiting: { done: () => void; fail: () => void }[] = [];
    const load = (): Promise<void> =>
      new Promise((done, no) => waiting.push({ done, fail: () => no(new Error("no")) }));
    render(<Pagination pages={40} onPageChange={load} />);
    fireEvent.click(button("Next page"));
    fireEvent.click(button("Next page"));
    await settle(waiting[0].done);
    assert.equal(current(), "3", "still the one asked for");
    await settle(waiting[1].fail);
    assert.equal(current(), "2");
  });

  it("follows a page kept outside while it loads", async () => {
    const App = (): ReactElement => {
      const [page, setPage] = useState(1);
      const load = async (to: number): Promise<void> => {
        await Promise.resolve();
        setPage(to);
      };
      return <Pagination pages={9} page={page} onPageChange={load} />;
    };
    render(<App />);
    fireEvent.click(button("Page 3"));
    assert.equal(current(), "3");
    await settle(() => undefined);
    assert.equal(current(), "3");
  });

  it("is made of links, which a plain press can be kept from", () => {
    const seen: number[] = [];
    render(<Pagination pages={40} hrefFor={(n) => `#p${n}`} onPageChange={(page) => void seen.push(page)} />);
    const link = (name: string): HTMLElement => screen.getByRole("link", { name });
    assert.equal(link("Page 3").getAttribute("href"), "#p3");
    assert.equal(fireEvent.click(link("Page 3")), false, "kept");
    assert.equal(fireEvent.click(link("Page 4"), { ctrlKey: true }), true, "left to the browser");
    type(gaps()[0], "20");
    assert.deepEqual(seen, [3, 20]);
    assert.equal(link("Page 20").getAttribute("aria-current"), "page");
  });

  it("is short when the numbers don't fit, and leaves nothing behind", () => {
    const { unmount } = render(<Pagination pages={40} />);
    const nav = screen.getByRole("navigation");
    const list = document.querySelector(".anwyn-pages-list");
    assert.ok(list);
    act(() => {
      resize(list, 280, 40);
      resize(nav, 270, 40);
    });
    assert.ok(nav.hasAttribute("data-anwyn-narrow"));
    act(() => resize(nav, 400, 40));
    assert.ok(!nav.hasAttribute("data-anwyn-narrow"));
    act(() => setMedia("(pointer: coarse)", true));
    const now = document.querySelector<HTMLInputElement>(".anwyn-pages-now");
    assert.equal(now?.value, "1");
    type(now, "12");
    assert.equal(now.value, "12");
    unmount();
    assertClean();
  });
});
