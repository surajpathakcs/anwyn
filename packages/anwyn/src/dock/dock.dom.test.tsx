import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Dock, type DockItem } from "./index";

const chosen: string[] = [];
const items: DockItem[] = [
  { id: "a", label: "Kettle", icon: <svg />, onSelect: () => chosen.push("a") },
  { id: "b", label: "Key", icon: <svg />, href: "#key", current: true },
  { id: "c", label: "Post", icon: <svg />, badge: 120 },
];

describe("Dock", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("is a named list of links and buttons, and passes props and ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(
      <StrictMode>
        <Dock ref={ref} className="c" data-x="1" label="The house" items={items} />
      </StrictMode>,
    );
    assert.ok(ref.current === screen.getByRole("navigation", { name: "The house" }));
    assert.equal(ref.current.className, "anwyn-dock c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(screen.getAllByRole("listitem").length, 3);
    assert.equal(screen.getByRole("link", { name: "Key" }).getAttribute("aria-current"), "page");
    assert.equal(screen.getByRole("button", { name: "Post, 99+ new" }).textContent, "99+");
  });

  it("tints a tile and sets an item apart only when asked", () => {
    render(
      <Dock
        label="The house"
        items={[
          { id: "a", label: "Kettle", icon: <svg /> },
          { id: "b", label: "Key", icon: <svg />, tint: "#2f7d5b", apart: true },
        ]}
      />,
    );
    const [plain, tinted] = screen.getAllByRole("listitem");
    assert.equal(plain.hasAttribute("data-anwyn-apart"), false);
    assert.equal(plain.querySelector("[data-anwyn-tinted]"), null);
    assert.equal(tinted.hasAttribute("data-anwyn-apart"), true);
    const face = tinted.querySelector<HTMLElement>("[data-anwyn-tinted]");
    assert.equal(face?.style.getPropertyValue("--anwyn-dock-tint"), "#2f7d5b");
  });

  it("chooses, moves by key and names the focused icon", () => {
    render(<Dock label="The house" items={items} />);
    const kettle = screen.getByRole("button", { name: "Kettle" });
    fireEvent.click(kettle);
    assert.deepEqual(chosen, ["a"]);
    kettle.focus();
    fireEvent.keyDown(kettle, { key: "End" });
    assert.ok(document.activeElement === screen.getByRole("button", { name: /Post/ }));
    assert.equal(document.querySelector(".anwyn-dock-label")?.textContent, "Post");
    fireEvent.keyDown(document.activeElement, { key: "ArrowRight" });
    assert.ok(document.activeElement === kettle);
  });

  it("leaves nothing behind", () => {
    const { unmount } = render(
      <StrictMode>
        <Dock label="The house" items={items} />
      </StrictMode>,
    );
    fireEvent.pointerMove(screen.getByRole("navigation"), { pointerType: "mouse", clientX: 10 });
    unmount();
    assertClean();
  });
});
