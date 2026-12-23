import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, pendingTimers, resetStubs, resize, setMedia } from "../../test/stubs";
import { Scene, type SceneRoom } from "./index";

const room: SceneRoom = {
  photo: "/room.webp",
  size: [1280, 960],
  screen: [
    [492, 130],
    [1053, 171],
    [995, 591],
    [437, 508],
  ],
  dim: "/dim.webp",
  brightness: [0.4, 0.6],
};
const page = { shot: "/page.webp", alt: "The Quirran website" };

const root = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>(".anwyn-scene");
  assert.ok(el);
  return el;
};
const state = (): string | undefined => root().dataset.anwynState;
const shot = (): HTMLElement => screen.getByRole("img", { name: page.alt });

/** jsdom fetches no pictures. This one is `tall` times as tall as it is wide. */
async function load(tall = 3): Promise<void> {
  await act(async () => {
    for (const img of document.querySelectorAll("img")) {
      Object.defineProperty(img, "naturalWidth", { value: 1000, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: 1000 * tall, configurable: true });
      Object.defineProperty(img, "decode", { value: () => Promise.resolve(), configurable: true });
      fireEvent.load(img);
    }
    await new Promise(setImmediate);
  });
}
/** Comes into view, waits for the browser to settle, and only then starts to wake. */
async function wake(tall?: number): Promise<void> {
  await load(tall);
  act(() => intersect(root(), true));
  act(() => frames.run(30));
  act(() => frames.run(180));
}

describe("Scene", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props, className and ref to the root, and leaves nothing behind", async () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Scene ref={ref} className="c" data-x="1" room={room} {...page} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-scene c");
    assert.equal(ref.current.dataset.x, "1");
    await wake();
    unmount();
    assertClean();
  });

  it("sleeps until it is in view, then wakes once and says so", async () => {
    const seen: boolean[] = [];
    render(<Scene room={room} {...page} onAwakeChange={(awake) => seen.push(awake)} />);
    assert.equal(state(), "loading");
    await load();
    assert.equal(state(), "asleep");
    act(() => frames.run(60));
    assert.deepEqual(seen, []);
    act(() => intersect(root(), true));
    act(() => frames.run(40));
    assert.equal(state(), "waking");
    act(() => frames.run(180));
    assert.equal(state(), "awake");
    assert.deepEqual(seen, [true]);
  });

  it("rests without running, and stops when asked", async () => {
    render(<Scene room={room} {...page} scroll="auto" labels={{ pause: "Halt" }} />);
    await wake();
    assert.equal(frames.pending(), 0);
    assert.equal(pendingTimers(), 1);
    fireEvent.click(screen.getByRole("button", { name: "Halt" }));
    act(() => frames.run(10));
    assert.ok(screen.getByRole("button", { name: "Play" }));
    assert.equal(frames.pending(), 0);
    assert.equal(pendingTimers(), 0);
  });

  it("has no button when nothing moves by itself", async () => {
    render(<Scene room={room} {...page} />);
    await wake(0.2);
    assert.equal(state(), "awake");
    assert.equal(screen.queryByRole("button"), null);
    cleanup();
    render(<Scene room={room} {...page} scroll="none" />);
    await wake();
    assert.equal(screen.queryByRole("button"), null);
  });

  it("does what awake says", async () => {
    const { rerender } = render(<Scene room={room} {...page} awake={false} />);
    await wake();
    assert.equal(state(), "asleep");
    rerender(<Scene room={room} {...page} awake />);
    act(() => frames.run(60));
    assert.equal(state(), "waking");
    rerender(<Scene room={room} {...page} awake={false} />);
    act(() => frames.run(200));
    assert.equal(state(), "asleep");
    assert.equal(frames.pending(), 0);
  });

  it("is awake and still under reduced motion", async () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    render(<Scene room={room} {...page} />);
    await load();
    act(() => intersect(root(), true));
    act(() => frames.run(5));
    assert.equal(state(), "still");
    assert.equal(screen.queryByRole("button"), null);
    assert.equal(frames.pending(), 0);
    assert.equal(pendingTimers(), 0);
    assert.equal(root().querySelector<HTMLElement>(".anwyn-scene-cover")?.style.opacity, "0");
  });

  it("keeps live content out of reach while it sleeps", () => {
    const live = <button type="button">Book</button>;
    const { rerender } = render(
      <Scene room={room} label="The booking app" awake={false}>
        {live}
      </Scene>,
    );
    assert.ok(screen.getByRole("group", { name: "The booking app" }));
    const box = root().querySelector(".anwyn-scene-live");
    assert.ok(box);
    assert.equal(box.hasAttribute("inert"), true);
    rerender(
      <Scene room={room} label="The booking app" awake>
        {live}
      </Scene>,
    );
    assert.equal(box.hasAttribute("inert"), false);
  });

  it("stays asleep when a picture fails, and still says what it was", async () => {
    render(<Scene room={room} {...page} />);
    await act(async () => {
      fireEvent.error(shot());
      await new Promise(setImmediate);
    });
    act(() => intersect(root(), true));
    act(() => frames.run(60));
    assert.equal(state(), "error");
    assert.ok(shot());
    assert.equal(frames.pending(), 0);
  });

  it("hides the page when the corners can't be a screen's", () => {
    const [a, b, c, d] = room.screen;
    render(<Scene room={{ ...room, screen: [a, c, b, d] }} {...page} />);
    assert.equal(root().querySelector<HTMLElement>(".anwyn-scene-screen")?.style.display, "none");
  });

  it("fits the photo to its width", () => {
    render(<Scene room={room} {...page} />);
    act(() => resize(root(), 640, 480));
    assert.equal(root().querySelector<HTMLElement>(".anwyn-scene-space")?.style.transform, "scale(0.5)");
  });
});
