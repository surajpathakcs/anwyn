import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Embed } from "./index";

const YOUTUBE = "https://www.youtube-nocookie.com";
const src = "https://youtu.be/aqz-KE-bpKQ?t=30";
const frame = (): HTMLIFrameElement => {
  const el = document.querySelector("iframe");
  assert.ok(el);
  return el;
};
const from = (info: object, origin = YOUTUBE, source: Window | null = frame().contentWindow): void => {
  const data = JSON.stringify({ event: "infoDelivery", info });
  act(() => void window.dispatchEvent(new window.MessageEvent("message", { data, origin, source })));
};
const press = async (name: RegExp): Promise<void> => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
};
const start = (): number => Number(new URL(frame().src).searchParams.get("start"));

describe("Embed", () => {
  beforeEach(() => {
    resetStubs();
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
  });
  afterEach(cleanup);

  it("has no frame until pressed, and takes the root's props", () => {
    const ref = createRef<HTMLElement>();
    render(<Embed ref={ref} src={src} title="Bunny" className="mine" id="film" />);
    assert.ok(ref.current?.matches("#film.anwyn-embed.mine"));
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Play Bunny" }));
    assert.ok(document.head.querySelector(`link[rel=preconnect][href="${YOUTUBE}"]`));
    assert.equal(document.querySelector("iframe"), null);
  });

  it("opens the player, folds back on Escape, and carries on where it was", async () => {
    const { unmount } = render(<Embed src={src} title="Bunny" />, { wrapper: StrictMode });
    await press(/^Play Bunny/);
    assert.ok(screen.getByRole("dialog", { name: "Bunny" }));
    assert.equal(frame().title, "Bunny");
    assert.equal(frame().getAttribute("referrerpolicy"), "strict-origin-when-cross-origin");
    assert.equal(start(), 30);
    fireEvent.load(frame());
    // Only their frame, from their address, is listened to.
    from({ currentTime: 99 }, "https://evil.example");
    from({ currentTime: 99 }, YOUTUBE, window);
    from({ currentTime: 47.6 });
    await act(async () => {
      fireEvent(screen.getByRole("dialog"), new window.Event("cancel", { cancelable: true }));
      await Promise.resolve();
    });
    assert.equal(document.querySelector("iframe"), null);
    assert.equal(screen.queryByRole("dialog"), null);
    assert.ok(document.activeElement === screen.getByRole("button", { name: /^Play Bunny/ }));
    await press(/^Play Bunny/);
    assert.equal(start(), 47);
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 20)); // jsdom posts messages on a timer
    assertClean();
  });

  it("folds back at the end, and offers to play again from the start", async () => {
    render(<Embed src={src} title="Bunny" opens="inline" />);
    await press(/^Play Bunny/);
    assert.equal(screen.queryByRole("dialog"), null);
    from({ playerState: 0 });
    assert.equal(document.querySelector("iframe"), null);
    await press(/^Play Bunny again/);
    assert.equal(start(), 30);
  });

  it("closes on its button and on a press outside", async () => {
    render(<Embed src={src} title="Bunny" />);
    await press(/^Play Bunny/);
    await press(/^Close$/);
    assert.equal(screen.queryByRole("dialog"), null);
    await press(/^Play Bunny/);
    const stage = document.querySelector(".anwyn-embed-stage");
    assert.ok(stage);
    await act(async () => {
      fireEvent.click(stage);
      await Promise.resolve();
    });
    assert.equal(screen.queryByRole("dialog"), null);
  });

  it("gives a plain link for an address it can't play", () => {
    const warn = mock.method(console, "warn", () => undefined);
    render(<Embed src="https://example.com/film" title="Coast" />);
    assert.equal(screen.getByRole("link", { name: "Watch Coast" }).getAttribute("href"), "https://example.com/film");
    assert.equal(screen.queryByRole("button"), null);
    assert.equal(warn.mock.callCount(), 1);
    warn.mock.restore();
  });
});
