import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { ThemeSwitch } from "./index";

const root = document.documentElement;
function Site({ log }: { log?: (dark: boolean) => void }) {
  const [dark, setDark] = useState(false);
  return (
    <ThemeSwitch
      dark={dark}
      onDarkChange={(next) => {
        log?.(next);
        setDark(next);
      }}
    />
  );
}
const checked = (): string | null => screen.getByRole("switch", { name: "Dark mode" }).getAttribute("aria-checked");

describe("ThemeSwitch", () => {
  beforeEach(resetStubs);
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(document, "startViewTransition");
  });

  it("just changes the theme where the browser can't do more", () => {
    const seen: boolean[] = [];
    render(<Site log={(dark) => seen.push(dark)} />);
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("switch"));
    assert.deepEqual(seen, [true, false]);
    assert.ok(!root.hasAttribute("data-anwyn-night"));
  });

  it("changes everything inside the transition, and tidies up only after the last one", async () => {
    const ends: (() => void)[] = [];
    Object.assign(document, {
      startViewTransition(change: () => void) {
        const before = checked();
        change();
        assert.notEqual(checked(), before);
        return { ready: Promise.resolve(), finished: new Promise<void>((resolve) => ends.push(resolve)) };
      },
    });
    const { unmount } = render(<Site />);
    fireEvent.click(screen.getByRole("switch"));
    assert.equal(root.getAttribute("data-anwyn-night"), "falls");
    fireEvent.click(screen.getByRole("switch"));
    ends[0]();
    await Promise.resolve();
    assert.equal(root.getAttribute("data-anwyn-night"), "lifts");
    ends[1]();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.ok(!root.hasAttribute("data-anwyn-night"));
    assert.equal(root.style.length, 0);
    unmount();
    assertClean();
  });

  it("hears a press that the browser gave to something else because the page is pictured", async () => {
    const ends: (() => void)[] = [];
    Object.assign(document, {
      startViewTransition(change: () => void) {
        change();
        return { ready: Promise.resolve(), finished: new Promise<void>((resolve) => ends.push(resolve)) };
      },
    });
    let behind = 0;
    render(
      <div onClick={(event) => (behind += Number(event.target === event.currentTarget))} data-testid="behind">
        <Site />
      </div>,
    );
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(root, { clientX: 50, clientY: 50 }); // beside the switch
    assert.equal(checked(), "true");
    fireEvent.click(root); // jsdom puts every box at 0 0
    assert.equal(checked(), "false");
    assert.equal(root.getAttribute("data-anwyn-night"), "lifts");
    fireEvent.click(screen.getByTestId("behind"), { detail: 1 }); // Firefox
    assert.equal(checked(), "true");
    assert.equal(behind, 0);
    fireEvent.click(screen.getByTestId("behind")); // a key, not a press
    assert.equal(checked(), "true");
    assert.equal(behind, 1);
    for (const end of ends) end();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(root);
    assert.equal(checked(), "true");
  });

  it("skips the show with reduced motion, and does nothing if you prevent the click", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    Object.assign(document, { startViewTransition: () => assert.fail("it shouldn't") });
    render(<Site />);
    fireEvent.click(screen.getByRole("switch"));
    assert.equal(checked(), "true");
    cleanup();
    const ref = createRef<HTMLButtonElement>();
    const change = (): void => assert.fail("it was prevented");
    render(
      <ThemeSwitch ref={ref} dark={false} onDarkChange={change} onClick={(e) => e.preventDefault()} label="Night" />,
    );
    fireEvent.click(screen.getByRole("switch", { name: "Night" }));
    assert.equal(ref.current?.className, "anwyn-theme");
  });
});
