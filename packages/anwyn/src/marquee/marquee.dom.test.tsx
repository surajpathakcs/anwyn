import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Marquee } from "./index";

describe("Marquee", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("is a named group whose copies are out of reach", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Marquee ref={ref} className="c" gap={12} label="Makers">
          <a href="#a">Oats</a>
        </Marquee>
      </StrictMode>,
    );
    assert.ok(ref.current === screen.getByRole("group", { name: "Makers" }));
    assert.equal(ref.current.className, "anwyn-marquee c");
    assert.equal(ref.current.style.getPropertyValue("--anwyn-marquee-gap"), "12px");
    assert.equal(screen.getAllByRole("link").length, 1);
    const groups = ref.current.querySelectorAll(".anwyn-marquee-group");
    assert.equal(groups.length, 2);
    assert.ok(groups[1].hasAttribute("inert"));
  });

  it("pauses and plays", () => {
    render(<Marquee label="Makers">Oats</Marquee>);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    assert.ok(screen.getByRole("button", { name: "Play" }));
    assert.ok(screen.getByRole("group").hasAttribute("data-anwyn-paused"));
  });

  it("never clicks a link at the end of a drag, and leaves nothing behind", () => {
    const { unmount } = render(
      <StrictMode>
        <Marquee label="Makers">
          <a href="#a">Oats</a>
        </Marquee>
      </StrictMode>,
    );
    const link = screen.getByRole("link");
    fireEvent.pointerDown(link, { pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 40 });
    assert.equal(fireEvent.click(link, { detail: 1 }), false);
    assert.equal(fireEvent.click(link, { detail: 1 }), true);
    unmount();
    assertClean();
  });
});
