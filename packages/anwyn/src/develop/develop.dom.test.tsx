import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act, cleanup, createEvent, fireEvent, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Develop, type DevelopPhoto } from "./index";
import { scatter } from "./scatter";

const five: DevelopPhoto[] = [0, 1, 2, 3, 4].map((i) => ({
  src: `/p${i}.jpg`,
  alt: `Alt ${i}`,
  caption: `Caption ${i}`,
}));
const BW = 100;
const BH = 120;

/** Sizes the table and every photo, and puts the table in view so the loop may run. */
function lay(container: HTMLElement): { root: HTMLElement; buttons: HTMLButtonElement[] } {
  const root = container.firstElementChild as HTMLElement;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>(".anwyn-develop-photo"));
  for (const b of buttons) resize(b, BW, BH);
  act(() => {
    resize(root, 600, 400);
    intersect(root, true);
  });
  return { root, buttons };
}

const translateX = (b: HTMLElement): number =>
  parseFloat(/translate\(([-\d.]+)px/.exec(b.style.transform)?.[1] ?? "NaN");
const rotation = (b: HTMLElement): number => parseFloat(/rotate\(([-\d.]+)deg/.exec(b.style.transform)?.[1] ?? "NaN");

describe("Develop", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Develop ref={ref} photos={five} className="c" style={{ width: 400 }} data-x="1" />);
    const root = container.firstElementChild as HTMLDivElement;
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c") && root.classList.contains("anwyn-develop"));
    assert.equal(root.style.width, "400px");
    assert.equal(root.dataset.x, "1");
  });

  it("hydrates the server markup without a warning or a changed layout", () => {
    const errors: unknown[] = [];
    const recoverable: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => void errors.push(args);
    try {
      const container = document.createElement("div");
      document.body.appendChild(container);
      container.innerHTML = renderToString(<Develop photos={five} seed={3} />);
      const before = Array.from(container.querySelectorAll("li")).map((li) => li.getAttribute("style"));
      let root: ReturnType<typeof hydrateRoot> | undefined;
      act(() => {
        root = hydrateRoot(container, <Develop photos={five} seed={3} />, {
          onRecoverableError: (e) => recoverable.push(e),
        });
      });
      const after = Array.from(container.querySelectorAll("li")).map((li) => li.getAttribute("style"));
      assert.deepEqual(after, before);
      assert.equal(recoverable.length, 0);
      assert.equal(errors.length, 0);
      act(() => root?.unmount());
      container.remove();
    } finally {
      console.error = original;
    }
  });

  it("gives every photo a button with the hint, and names a bare photo", () => {
    const photos = [...five];
    photos[2] = { src: "/bare.jpg", alt: "" };
    const { getAllByRole, container } = render(<Develop photos={photos} />);
    const buttons = getAllByRole("button");
    assert.equal(buttons.length, 5);
    const hint = container.querySelector(`[id$="-hint"]`);
    assert.ok(hint);
    assert.ok(hint.textContent.startsWith("Press Enter to pick it up."));
    for (const b of buttons) {
      assert.equal(b.getAttribute("aria-pressed"), "false");
      assert.equal(b.getAttribute("aria-describedby"), hint.id);
    }
    assert.equal(buttons[2].getAttribute("aria-label"), "Photo 3 of 5");
    assert.equal(buttons[0].getAttribute("aria-label"), null);
  });

  it("develops photos one after another once they are seen", () => {
    const { container } = render(<Develop photos={five} />);
    const { buttons } = lay(container);
    const img0 = buttons[0].querySelector<HTMLImageElement>("img");
    assert.ok(img0);
    act(() => intersect(buttons[0], true, 0.6));
    frames.run(2);
    assert.equal(buttons[0].dataset.anwynFilm, "developing");
    assert.match(img0.style.filter, /^url\("?#.+-f0"?\)$/);
    assert.equal(container.firstElementChild?.getAttribute("data-anwyn-state"), "developing");

    act(() => intersect(buttons[1], true, 0.6));
    act(() => frames.run(30)); // about 0.5s
    assert.equal(buttons[1].dataset.anwynFilm, "latent");
    act(() => frames.run(18)); // about 0.8s in all
    assert.equal(buttons[1].dataset.anwynFilm, "developing");

    act(() => frames.run(500));
    assert.equal(buttons[0].dataset.anwynFilm, "developed");
    assert.equal(img0.style.filter, "");
    assert.equal(buttons[2].dataset.anwynFilm, "latent");
  });

  it("shows photos developed when the duration is 0", () => {
    const { container } = render(<Develop photos={five} duration={0} />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(root.dataset.anwynState, "developed");
    assert.equal(root.querySelectorAll('[data-anwyn-film="developed"]').length, 5);
    assert.equal(frames.pending(), 0);
  });

  it("picks up, moves, turns and puts back with the keyboard", () => {
    const { container } = render(<Develop photos={five} />);
    const { buttons } = lay(container);
    const live = container.querySelector<HTMLElement>("[aria-live]");
    assert.ok(live);
    const b = buttons[2];
    const j = scatter(1, "/p2.jpg");

    act(() => b.focus());
    fireEvent.click(b, { detail: 0 });
    assert.equal(b.getAttribute("aria-pressed"), "true");
    assert.ok(b.hasAttribute("data-anwyn-held"));
    assert.equal(live.textContent, "Picked up Caption 2.");

    assert.equal(fireEvent.keyDown(b, { key: "ArrowRight" }), false);
    frames.run(60);
    assert.ok(Math.abs(translateX(b) - ((j.jx / 100) * BW + 16)) <= 0.5, b.style.transform);

    fireEvent.keyDown(b, { key: "r" });
    frames.run(60);
    assert.ok(Math.abs(rotation(b) - (j.rot + 5)) <= 0.5, b.style.transform);

    fireEvent.keyDown(b, { key: "Escape" });
    frames.run(60);
    assert.ok(Math.abs(translateX(b) - (j.jx / 100) * BW) <= 0.5, b.style.transform);
    assert.ok(Math.abs(rotation(b) - j.rot) <= 0.5);
    assert.equal(live.textContent, "Put Caption 2 back.");
    assert.equal(b.getAttribute("aria-pressed"), "false");

    fireEvent.click(b, { detail: 0 });
    assert.equal(b.getAttribute("aria-pressed"), "true");
    act(() => b.blur());
    assert.equal(b.getAttribute("aria-pressed"), "false");
    assert.ok(!b.hasAttribute("data-anwyn-held"));
  });

  it("does not swallow arrow keys on a photo that isn't held", () => {
    const { container } = render(<Develop photos={five} />);
    const { buttons } = lay(container);
    assert.equal(fireEvent.keyDown(buttons[0], { key: "ArrowRight" }), true);
  });

  /** A pointer event on the frames' clock. */
  const point = (type: "Down" | "Move" | "Up", el: Element, clientX: number): void => {
    const init = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX, clientY: 60 };
    const event = createEvent[`pointer${type}`](el, init);
    Object.defineProperty(event, "timeStamp", { value: performance.now() });
    fireEvent(el, event);
  };

  it("follows a mouse drag and slides on after the release", () => {
    const { container } = render(<Develop photos={five} />);
    const { buttons } = lay(container);
    const b = buttons[0];
    const start = translateX(b) || 0;
    point("Down", b, 50);
    assert.ok(b.hasAttribute("data-anwyn-held"));
    for (let i = 1; i <= 6; i++) {
      frames.run(1);
      point("Move", b, 50 + i * 20);
    }
    frames.run(1);
    point("Up", b, 170);
    assert.ok(!b.hasAttribute("data-anwyn-held"));
    frames.run(120);
    assert.ok(translateX(b) - start > 120, b.style.transform);
    assert.equal(frames.pending(), 0);
  });

  it("throws a photo flicked with a single move, let go before the next frame", () => {
    const { container } = render(<Develop photos={five} />);
    const b = lay(container).buttons[0];
    const start = translateX(b) || 0;
    point("Down", b, 50);
    frames.run(1);
    point("Move", b, 110);
    point("Up", b, 110);
    frames.run(120);
    assert.ok(translateX(b) - start > 60, b.style.transform);
  });

  it("with reduced motion shows everything developed and schedules no frames", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<Develop photos={five} />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(root.dataset.anwynState, "still");
    assert.equal(root.querySelectorAll('[data-anwyn-film="developed"]').length, 5);
    assert.equal(frames.pending(), 0);
  });

  it("leaves nothing running after unmount mid-development and mid-glide", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Develop photos={five} />
      </StrictMode>,
    );
    const { buttons } = lay(container);
    act(() => {
      intersect(buttons[0], true, 0.6);
      intersect(buttons[1], true, 0.6);
    });
    frames.run(10);
    fireEvent.click(buttons[2], { detail: 0 });
    fireEvent.keyDown(buttons[2], { key: "ArrowDown" });
    frames.run(2);
    unmount();
    assertClean();
  });
});
