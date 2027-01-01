import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Video } from "./index";

const chapters = [
  { at: 0, title: "Idea" },
  { at: 60, title: "Sketch" },
];
const film = (): HTMLVideoElement => {
  const el = document.querySelector<HTMLVideoElement>(".anwyn-video-film");
  assert.ok(el);
  return el;
};
const define = (el: object, name: string, value: unknown): void => {
  Object.defineProperty(el, name, { configurable: true, writable: true, value });
};

/** jsdom has films that never play: these do, two minutes long, and answer at once. */
function installFilms(): void {
  const proto = HTMLMediaElement.prototype;
  define(proto, "load", () => undefined);
  define(proto, "buffered", { length: 0 });
  define(proto, "duration", 120);
  define(proto, "textTracks", []);
  define(proto, "ended", false);
  define(proto, "readyState", 4);
  define(proto, "play", function (this: HTMLMediaElement) {
    define(this, "paused", false);
    this.dispatchEvent(new window.Event("play"));
    this.dispatchEvent(new window.Event("playing"));
    return Promise.resolve();
  });
  define(proto, "pause", function (this: HTMLMediaElement) {
    if (this.paused) return;
    define(this, "paused", true);
    this.dispatchEvent(new window.Event("pause"));
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
}
/** Presses the picture, and tells the film's length as the browser would. */
function open(): void {
  fireEvent.click(screen.getByRole("button", { name: /^Play / }));
  act(() => void film().dispatchEvent(new window.Event("loadedmetadata")));
}
const key = (name: string): boolean => fireEvent.keyDown(film(), { key: name });

describe("Video", () => {
  beforeEach(() => {
    resetStubs();
    sessionStorage.clear();
    installFilms();
  });
  afterEach(cleanup);

  it("fetches nothing until it's pointed at", () => {
    const ref = createRef<HTMLVideoElement>();
    render(<Video ref={ref} src="/a.mp4" title="Coast" className="mine" id="film" />);
    assert.equal(document.querySelector("video.anwyn-video-film"), null);
    assert.ok(document.querySelector("#film.anwyn-video.mine"));
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Play Coast" }));
    assert.equal(ref.current, film());
    assert.equal(film().paused, true);
  });

  it("opens playing, closes on Escape, and says where it is", async () => {
    render(<Video src="/a.mp4" title="Coast" chapters={chapters} />, { wrapper: StrictMode });
    open();
    assert.ok(screen.getByRole("dialog", { name: "Coast" }));
    assert.equal(film().paused, false);
    act(() => {
      film().currentTime = 65;
      film().dispatchEvent(new window.Event("timeupdate"));
    });
    const line = screen.getByRole("slider", { name: "Timeline" });
    assert.equal(line.getAttribute("aria-valuetext"), "1 minute 5 seconds of 2 minutes, Sketch");
    await act(async () => {
      fireEvent(screen.getByRole("dialog"), new window.Event("cancel", { cancelable: true }));
      await Promise.resolve();
    });
    assert.equal(film().paused, true);
    assert.equal(screen.queryByRole("dialog"), null);
    assert.ok(document.activeElement === screen.getByRole("button", { name: /^Play Coast/ }));
  });

  it("answers its keys", () => {
    render(<Video src="/a.mp4" title="Coast" captions={[{ src: "/a.vtt", lang: "en", label: "English" }]} />);
    open();
    key("5");
    assert.equal(film().currentTime, 60);
    act(() => void film().dispatchEvent(new window.Event("seeked")));
    key("ArrowRight");
    assert.equal(film().currentTime, 65);
    key("m");
    act(() => void film().dispatchEvent(new window.Event("volumechange")));
    assert.ok(screen.getByRole("button", { name: "Unmute" }));
    key("c");
    assert.equal(screen.getByRole("button", { name: "Captions: English" }).getAttribute("aria-pressed"), "true");
    key("k");
    assert.equal(film().paused, true);
  });

  it("plays one at a time, and remembers the sound", () => {
    render(
      <>
        <Video src="/a.mp4" title="One" opens="inline" />
        <Video src="/b.mp4" title="Two" opens="inline" />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Play One" }));
    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    const one = film();
    fireEvent.click(screen.getByRole("button", { name: "Play Two" }));
    const two = document.querySelectorAll<HTMLVideoElement>(".anwyn-video-film")[1];
    assert.deepEqual([one.paused, two.paused, two.muted], [true, false, true]);
  });

  it("goes back at the end, and offers to play again", () => {
    render(<Video src="/a.mp4" title="Coast" opens="inline" />);
    open();
    assert.equal(screen.queryByRole("button", { name: /^Play Coast/ }), null);
    act(() => {
      define(film(), "ended", true);
      film().dispatchEvent(new window.Event("ended"));
    });
    assert.ok(screen.getByRole("button", { name: "Play Coast again" }));
  });

  it("says when it didn't load, and tries again", () => {
    render(<Video src={[{ src: "/a.webm" }, { src: "/a.mp4" }]} title="Coast" />);
    open();
    const [first, last] = Array.from(film().querySelectorAll("source"));
    act(() => void first.dispatchEvent(new window.Event("error")));
    assert.equal(screen.queryByRole("alert"), null);
    act(() => void last.dispatchEvent(new window.Event("error")));
    assert.match(screen.getByRole("alert").textContent, /didn't load/);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    assert.equal(screen.queryByRole("alert"), null);
  });

  it("cleans up, also while it's open", () => {
    const { unmount } = render(<Video src="/a.mp4" title="Coast" />, { wrapper: StrictMode });
    open();
    const el = film();
    unmount();
    assert.equal(el.paused, true);
    assert.equal(document.documentElement.style.overflow, "");
    assertClean();
  });
});
