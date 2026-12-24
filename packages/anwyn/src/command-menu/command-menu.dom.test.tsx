import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, fakeDialogs, resetStubs, setMedia } from "../../test/stubs";
import { CommandMenu, type Command } from "./index";

let chosen: string[] = [];
const command = (label: string, group?: string): Command => ({
  id: label.toLowerCase(),
  label,
  group,
  onSelect: () => chosen.push(label),
});
const commands = [command("Skye", "Places"), command("Khumbu", "Places"), command("Print", "Actions")];

function Site(): ReactElement {
  const [open, setOpen] = useState(false);
  return <CommandMenu className="mine" commands={commands} open={open} onOpenChange={setOpen} />;
}
/** Lets what was started finish. */
const settle = (start: () => void): Promise<void> =>
  act(async () => {
    start();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
const shortcut = () => settle(() => fireEvent.keyDown(document.body, { key: "k", ctrlKey: true }));
const field = (): HTMLElement => screen.getByRole("combobox");
const active = (): string | undefined =>
  document.getElementById(field().getAttribute("aria-activedescendant") ?? "")?.textContent;

describe("CommandMenu", () => {
  beforeEach(() => {
    resetStubs();
    chosen = [];
    setMedia("(prefers-reduced-motion: reduce)", true);
    fakeDialogs();
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("stays open when React mounts it twice, as in development", async () => {
    render(
      <StrictMode>
        <Site />
      </StrictMode>,
    );
    await shortcut();
    await act(async () => Promise.resolve());
    assert.ok(screen.getByRole("dialog"));
  });

  it("opens and closes by its shortcut, and starts afresh each time", async () => {
    const { unmount } = render(<Site />);
    await shortcut();
    assert.equal(screen.getByRole("dialog").className, "anwyn-command mine");
    fireEvent.change(field(), { target: { value: "pri" } });
    await shortcut();
    assert.equal(screen.queryByRole("dialog"), null);
    await shortcut();
    assert.equal(screen.getAllByRole("option").length, 3);
    unmount();
    assertClean();
  });

  it("moves round by the arrow keys, and chooses by enter", async () => {
    render(<Site />);
    await shortcut();
    assert.equal(active(), "Skye");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    assert.equal(active(), "Khumbu");
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    assert.equal(active(), "Print");
    await settle(() => fireEvent.keyDown(field(), { key: "Enter" }));
    assert.deepEqual(chosen, ["Print"]);
    assert.equal(screen.queryByRole("dialog"), null);
  });

  it("goes to the best match as you type, and says when there's none", async () => {
    render(<Site />);
    await shortcut();
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.change(field(), { target: { value: "p" } });
    assert.equal(active(), "Print");
    fireEvent.change(field(), { target: { value: "zzz" } });
    assert.equal(screen.queryAllByRole("option").length, 0);
    assert.ok(screen.getByText("Nothing like that here."));
    fireEvent.keyDown(field(), { key: "Enter" });
    assert.deepEqual(chosen, []);
  });

  it("chooses by a press", async () => {
    render(<Site />);
    await shortcut();
    const row = screen.getByRole("option", { name: "Khumbu" });
    fireEvent.pointerMove(row);
    assert.equal(active(), "Khumbu");
    await settle(() => fireEvent.click(row));
    assert.deepEqual(chosen, ["Khumbu"]);
  });
});
