import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, type ComponentProps, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Peek, type PeekItem } from "./index";
import { COMPACT } from "./use-peek";

const image = (name: string, alt?: string) => ({ src: `/${name}.jpg`, width: 4, height: 5, alt });
const items: PeekItem[] = [
  { id: "a", title: "Harbour", href: "/a", image: image("a", "Boats") },
  { id: "b", title: "Letters", href: "/b" },
  { id: "c", title: "Hill", onSelect: () => undefined, image: image("c") },
];

const root = (): HTMLElement => document.querySelector(".anwyn-peek") ?? document.body;
const frame = (): HTMLElement => document.querySelector(".anwyn-peek-frame") ?? document.body;
const card = (): HTMLElement => document.querySelector(".anwyn-peek-card") ?? document.body;
const up = (): boolean => frame().hasAttribute("data-anwyn-on");
const folded = (): boolean => frame().hasAttribute("data-anwyn-folded");
const before = (): string => card().style.getPropertyValue("--anwyn-peek-before");
const row = (name: RegExp): HTMLElement => screen.getByRole(name.source === "Hill" ? "button" : "link", { name });
const see = (): void => act(() => intersect(root(), true));

function show(props: Partial<ComponentProps<typeof Peek>> = {}) {
  const make = (next: Partial<ComponentProps<typeof Peek>>): ReactElement => (
    <StrictMode>
      <Peek label="Work" items={items} {...next} />
    </StrictMode>
  );
  const view = render(make(props));
  return { ...view, again: (next: Partial<ComponentProps<typeof Peek>>) => view.rerender(make(next)) };
}

describe("Peek", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("loads no picture until the list comes near", () => {
    show();
    assert.equal(document.querySelector("img"), null);
    see();
    assert.equal(document.querySelectorAll(".anwyn-peek-slide img").length, 2);
    assert.equal(document.querySelector(".anwyn-peek-thumb img"), null);
    assert.ok(row(/Harbour Boats/));
  });

  it("follows the keys: shows a focused row's picture, folds for a row without, and Escape puts it away", () => {
    show();
    see();
    act(() => row(/Harbour/).focus());
    assert.ok(up());
    assert.equal(before(), "0");
    act(() => row(/Letters/).focus());
    assert.ok(!up());
    assert.ok(folded());
    act(() => row(/Hill/).focus());
    assert.ok(up() && !folded());
    assert.equal(before(), "1.25");
    fireEvent.keyDown(row(/Hill/), { key: "Escape" });
    assert.ok(!up());
    act(() => row(/Harbour/).focus());
    act(() => (document.activeElement as HTMLElement).blur());
    assert.ok(!up());
  });

  it("comes to a mouse, not to a finger, and a press doesn't move it to the row's end", () => {
    show();
    see();
    fireEvent.pointerOver(row(/Hill/), { pointerType: "touch" });
    assert.ok(!up());
    fireEvent.pointerOver(row(/Hill/), { pointerType: "mouse", clientX: 10, clientY: 10 });
    assert.ok(up());
    assert.equal(screen.getAllByRole("listitem")[2]?.hasAttribute("data-anwyn-on"), true);
    fireEvent.pointerLeave(screen.getByRole("list"));
    assert.ok(!up());
    fireEvent.pointerDown(row(/Hill/));
    act(() => row(/Hill/).focus());
    assert.ok(!up());
  });

  it("gives each row its own thumb when nothing can float", () => {
    setMedia(COMPACT, true);
    show();
    see();
    assert.equal(document.querySelectorAll(".anwyn-peek-thumb img").length, 2);
    assert.equal(document.querySelectorAll(".anwyn-peek-thumb[data-anwyn-none]").length, 1);
    assert.equal(document.querySelector(".anwyn-peek-slide"), null);
    act(() => row(/Harbour/).focus());
    assert.ok(!up());
  });

  it("counts a picture that fails as none", () => {
    show();
    see();
    const broken = document.querySelector(".anwyn-peek-slide img");
    assert.ok(broken);
    fireEvent.error(broken);
    assert.equal(document.querySelectorAll(".anwyn-peek-slide").length, 1);
    act(() => row(/Harbour/).focus());
    assert.ok(!up() && folded());
  });

  it("takes new items, even losing the one on show, and none at all", () => {
    const { again } = show();
    see();
    act(() => row(/Hill/).focus());
    again({ items: items.slice(0, 2) });
    assert.ok(!up());
    again({ items: [] });
    assert.equal(screen.queryAllByRole("listitem").length, 0);
    again({ items: [{ id: "x", title: "Alone" }] });
    assert.equal(document.querySelector(".anwyn-peek-thumb"), null);
  });

  it("uses your link component and size, and leaves nothing behind", () => {
    const Link = (props: ComponentProps<"a">): ReactElement => <a data-mine="" {...props} />;
    const { unmount } = show({ as: Link, size: "12em" });
    see();
    assert.equal(document.querySelectorAll("a[data-mine]").length, 2);
    assert.equal(root().style.getPropertyValue("--anwyn-peek-size"), "12em");
    fireEvent.pointerOver(row(/Harbour/), { pointerType: "mouse" });
    fireEvent.scroll(window);
    unmount();
    assertClean();
  });
});
