import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, resize } from "../../test/stubs";
import { Gallery, type GalleryPhoto } from "./index";

const photo = (id: string, tags: string[]): GalleryPhoto => ({
  id,
  src: `${id}.jpg`,
  alt: id,
  width: 1500,
  height: 1000,
  tags,
});
const photos = [photo("one", ["Water"]), photo("two", ["Hills"]), photo("three", ["Water"]), photo("four", ["Hills"])];

const tiles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(".anwyn-gallery-tile")];
const at = (): string[] => tiles().map((tile) => tile.style.translate);
const widen = (width: number): void => {
  const gauge = document.querySelector(".anwyn-gallery-gauge");
  assert.ok(gauge);
  act(() => resize(gauge, width, 0));
};

describe("Gallery", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("lays the wall out once it has a width, under StrictMode", () => {
    render(
      <StrictMode>
        <Gallery photos={photos} size={200} gap={20} />
      </StrictMode>,
    );
    assert.deepEqual(at(), ["", "", "", ""]);
    widen(620);
    assert.deepEqual(at(), ["0px", "320px", "0px 220px", "320px 220px"]);
    assert.equal(document.querySelector<HTMLElement>(".anwyn-gallery-wall")?.style.height, "420px");
  });

  it("filters by chip and by key, and says how many", () => {
    const seen: string[] = [];
    render(<Gallery photos={photos} size={200} gap={20} onTagChange={(tag) => seen.push(tag)} />);
    widen(620);
    assert.equal(screen.getByRole("status").textContent, "");
    fireEvent.click(screen.getByRole("radio", { name: /Water/ }));
    assert.equal(screen.getByRole("status").textContent, "2 photos");
    assert.deepEqual(at(), ["0px", "320px", "320px", "320px 220px"]);
    assert.deepEqual(
      tiles().map((tile) => tile.hasAttribute("data-anwyn-gone")),
      [false, true, false, true],
    );
    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" });
    assert.ok(document.activeElement === screen.getByRole("radio", { name: /Hills/ }));
    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "Home" });
    assert.deepEqual(seen, ["Water", "Hills", ""]);
    assert.ok(tiles().every((tile) => !tile.hasAttribute("data-anwyn-gone")));
  });

  it("has one tab stop among buttons, and arrows go to neighbours", () => {
    const picked: [string, number][] = [];
    render(<Gallery photos={photos} size={200} gap={20} onSelect={(p, i) => picked.push([p.id, i])} />);
    widen(620);
    const button = (name: string): HTMLElement => screen.getByRole("button", { name: `Open ${name}` });
    assert.deepEqual(
      ["one", "two", "three", "four"].map((n) => button(n).tabIndex),
      [0, -1, -1, -1],
    );
    act(() => button("one").focus());
    fireEvent.keyDown(button("one"), { key: "ArrowDown" });
    assert.ok(document.activeElement === button("three"));
    fireEvent.keyDown(button("three"), { key: "End" });
    assert.ok(document.activeElement === button("four"));
    assert.equal(button("four").tabIndex, 0);
    fireEvent.click(button("two"));
    assert.deepEqual(picked, [["two", 1]]);
  });

  it("follows the photos as they change, and leaves nothing behind", () => {
    const { rerender, unmount } = render(<Gallery photos={photos} size={200} gap={20} defaultTag="Hills" />);
    widen(620);
    rerender(<Gallery photos={photos.slice(0, 1)} size={200} gap={20} defaultTag="Hills" />);
    // The kind has gone, so everything that's left is shown.
    assert.equal(tiles().length, 1);
    assert.deepEqual(at(), ["0px"]);
    rerender(<Gallery photos={photos} size={200} gap={20} />);
    assert.equal(tiles().filter((tile) => tile.hasAttribute("data-anwyn-gone")).length, 2);
    rerender(<Gallery photos={[]} />);
    assert.equal(screen.queryByRole("radiogroup"), null);
    unmount();
    assertClean();
  });

  it("shows the words of a photo that fails", () => {
    render(<Gallery photos={photos.slice(0, 1)} />);
    fireEvent.error(screen.getByRole("img", { name: "one" }));
    assert.equal(document.querySelector(".anwyn-gallery-alt")?.textContent, "one");
  });
});
