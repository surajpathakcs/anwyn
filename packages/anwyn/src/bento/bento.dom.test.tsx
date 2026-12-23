import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Bento, BentoCard } from "./index";

describe("Bento", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has neither of these.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("passes props and refs on, and carries one light over all the cards", () => {
    const grid = createRef<HTMLUListElement>();
    const card = createRef<HTMLLIElement>();
    const { unmount } = render(
      <Bento ref={grid} className="g">
        <BentoCard ref={card} className="c" title="Skye" />
      </Bento>,
    );
    assert.equal(grid.current?.className, "anwyn-bento g");
    assert.equal(card.current?.className, "anwyn-bento-card c");
    fireEvent.pointerMove(card.current, { pointerType: "mouse", clientX: 12, clientY: 30 });
    assert.equal(grid.current.style.getPropertyValue("--anwyn-bento-x"), "12px");
    unmount();
    assertClean();
  });

  it("gives a card without a picture no picture box when opened", () => {
    render(
      <Bento>
        <BentoCard title="Skye" detail={<p>One road.</p>} />
      </Bento>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Skye" }));
    assert.equal(screen.getByRole("dialog").querySelector(".anwyn-bento-picture"), null);
  });

  it("opens a card into a named dialog, and closes it by button and by escape", async () => {
    render(
      <Bento>
        <BentoCard title="Skye" detail={<p>One road.</p>} />
      </Bento>,
    );
    const open = (): HTMLElement => {
      fireEvent.click(screen.getByRole("button", { name: "Skye" }));
      return screen.getByRole("dialog", { name: "Skye" });
    };
    assert.ok(open().textContent.includes("One road."));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      await Promise.resolve();
    });
    assert.equal(screen.queryByRole("dialog"), null);

    const cancel = new window.Event("cancel", { cancelable: true });
    const dialog = open();
    await act(async () => {
      fireEvent(dialog, cancel);
      await Promise.resolve();
    });
    assert.ok(cancel.defaultPrevented);
    assert.equal(screen.queryByRole("dialog"), null);
  });
});
