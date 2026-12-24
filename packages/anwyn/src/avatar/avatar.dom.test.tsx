import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Avatar, AvatarGroup } from "./index";

const photo = (): HTMLImageElement | null => document.querySelector("img");
/** The browser has it: jsdom never loads one. */
const load = async (img: HTMLImageElement | null): Promise<void> => {
  assert.ok(img);
  await act(async () => {
    fireEvent.load(img);
    await new Promise((resolve) => setTimeout(resolve));
  });
};

describe("Avatar", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("is one image with a name, and passes props and ref to the root", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Avatar ref={ref} className="c" data-x="1" name="Ada Lovelace" status="busy" statusLabel="in a meeting" />);
    assert.ok(ref.current === screen.getByRole("img", { name: "Ada Lovelace, in a meeting" }));
    assert.equal(ref.current.className, "anwyn-avatar c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.textContent, "AL");
  });

  it("keeps the initials until the photo is ready, and for good if it fails", async () => {
    const { rerender, unmount } = render(
      <StrictMode>
        <Avatar name="Ada" src="/a.jpg" />
      </StrictMode>,
    );
    assert.equal(photo()?.dataset.state, "waiting");
    await load(photo());
    assert.equal(photo()?.dataset.state, "arrived");
    rerender(
      <StrictMode>
        <Avatar name="Ada" src="/b.jpg" />
      </StrictMode>,
    );
    const second = photo();
    assert.ok(second);
    assert.equal(second.dataset.state, "waiting", "another photo starts over");
    await act(async () => {
      fireEvent.error(second);
      await new Promise((resolve) => setTimeout(resolve));
    });
    assert.equal(photo()?.dataset.state, "waiting");
    assert.equal(document.querySelector(".anwyn-avatar-initials")?.textContent, "A");
    unmount();
    assertClean();
  });

  it("shows a photo the browser has at once, unless the initials were seen", async () => {
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "complete");
    const width = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "naturalWidth");
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, get: () => true });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", { configurable: true, get: () => 10 });
    try {
      render(<Avatar name="Ada" src="/a.jpg" />);
      assert.equal(photo()?.dataset.state, "there");
      cleanup();
      const { rerender } = render(<Avatar name="Ada" />);
      rerender(<Avatar name="Ada" src="/a.jpg" />);
      assert.equal(photo()?.dataset.state, "waiting");
      await act(() => new Promise((resolve) => setTimeout(resolve)));
      assert.equal(photo()?.dataset.state, "arrived");
    } finally {
      if (complete) Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
      if (width) Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", width);
    }
  });

  it("draws somebody for no name, and hides them from screen readers", () => {
    const { container } = render(<Avatar name=" " />);
    assert.ok(container.querySelector("svg"));
    assert.ok(screen.queryByRole("img") === null);
  });
});

describe("AvatarGroup", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);
  const names = ["Ada", "Bea", "Cy", "Dee", "Eli", "Flo"];
  const faces = (count: number) => names.slice(0, count).map((name) => <Avatar key={name} name={name} />);
  const shown = (): string[] => screen.getAllByRole("img").map((el) => el.getAttribute("aria-label") ?? "");

  it("shows as many as max, and a single one left over", () => {
    const { rerender } = render(<AvatarGroup label="Staff">{faces(6)}</AvatarGroup>);
    assert.deepEqual(shown(), ["Ada", "Bea", "Cy", "Dee", "2 more"]);
    rerender(<AvatarGroup label="Staff">{faces(5)}</AvatarGroup>);
    assert.deepEqual(shown(), ["Ada", "Bea", "Cy", "Dee", "Eli"]);
    rerender(
      <AvatarGroup label="Staff" total={9}>
        <>{faces(3)}</>
        {null}
      </AvatarGroup>,
    );
    assert.deepEqual(shown(), ["Ada", "Bea", "Cy", "6 more"]);
  });

  it("says how many in few enough figures, and smaller when there are more", () => {
    const { rerender } = render(<div />);
    for (const [total, says, long] of [
      [12, "+8", "2"],
      [120, "+116", "4"],
      [1234, "+1.2k", "4.5"],
      [25_404, "+25k", "4"],
    ] as const) {
      rerender(
        <AvatarGroup label="Staff" total={total}>
          {faces(4)}
        </AvatarGroup>,
      );
      const count = document.querySelector<HTMLElement>(".anwyn-avatar-more > span");
      assert.equal(count?.textContent, says);
      assert.equal(count.style.getPropertyValue("--anwyn-avatar-long"), long);
    }
  });

  it("makes the rest a button", () => {
    let asked = 0;
    render(
      <AvatarGroup label="Staff" max={2} onMore={() => asked++} labels={{ more: (n) => `And ${n} others` }}>
        {faces(6)}
      </AvatarGroup>,
    );
    fireEvent.click(screen.getByRole("button", { name: "And 4 others" }));
    assert.equal(asked, 1);
  });

  it("opens for a finger, closes for a press outside, and leaves nothing behind", () => {
    const { unmount } = render(<AvatarGroup label="Staff">{faces(3)}</AvatarGroup>);
    const group = screen.getByRole("group", { name: "Staff" });
    fireEvent.pointerUp(group, { pointerType: "mouse" });
    assert.ok(!group.hasAttribute("data-anwyn-spread"));
    fireEvent.pointerUp(group, { pointerType: "touch" });
    assert.ok(group.hasAttribute("data-anwyn-spread"));
    fireEvent.pointerDown(group);
    assert.ok(group.hasAttribute("data-anwyn-spread"));
    fireEvent.pointerDown(document.body);
    assert.ok(!group.hasAttribute("data-anwyn-spread"));
    fireEvent.pointerUp(group, { pointerType: "touch" });
    unmount();
    assertClean();
  });
});
