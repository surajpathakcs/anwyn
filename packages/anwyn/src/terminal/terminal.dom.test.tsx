import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Terminal, type TerminalStep } from "./index";

const steps: TerminalStep[] = [{ run: "one" }, { out: "said" }, { ask: "Sure?", answer: "yes" }, { run: "two --all" }];
const turns = (): (string | null)[] =>
  Array.from(document.querySelectorAll(".anwyn-terminal-line")).map((el) => el.getAttribute("data-anwyn-turn"));
const all = ["done", "done", "done", "done", "now"];

function clipboard(refuse = false): string[] {
  const copied: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (text: string) => {
        copied.push(text);
        return refuse ? Promise.reject(new Error("no")) : Promise.resolve();
      },
    },
  });
  return copied;
}

describe("Terminal", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("shows the rest at a press or by its button, and plays again", () => {
    render(<Terminal steps={steps} />, { wrapper: StrictMode });
    assert.deepEqual(turns(), ["now", "yet", "yet", "yet", "yet"]);
    fireEvent.click(screen.getByText("said"));
    assert.deepEqual(turns(), all);
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    assert.equal(turns()[0], "now");
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    assert.deepEqual(turns(), all);
  });

  it("takes a double click on its button for one press", () => {
    render(<Terminal steps={steps} />);
    const button = screen.getByRole("button", { name: "Skip" });
    fireEvent.click(button, { detail: 1 });
    fireEvent.click(button, { detail: 2 });
    assert.deepEqual(turns(), all);
    fireEvent.click(button, { detail: 1 });
    fireEvent.click(button, { detail: 2 });
    assert.equal(turns()[0], "now");
  });

  it("shows the rest when focus comes to something that isn't there to see yet", () => {
    render(<Terminal steps={[{ run: "one" }, { out: <a href="#x">the house</a> }]} />);
    act(() => screen.getByRole("link").focus());
    assert.deepEqual(turns(), ["done", "done", "now"]);
  });

  it("has nothing to copy without a command", () => {
    render(<Terminal steps={[{ out: "said" }]} />);
    assert.equal(screen.queryByRole("button", { name: "Copy" }), null);
  });

  it("copies the commands only, and says if it can't", async () => {
    const copied = clipboard();
    const press = (): Promise<void> =>
      act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy" }));
        await Promise.resolve();
        await Promise.resolve();
      });
    render(<Terminal steps={steps} />);
    await press();
    assert.deepEqual(copied, ["one\ntwo --all"]);
    assert.equal(screen.getByRole("status").textContent, "Copied");
    clipboard(true);
    await press();
    assert.match(screen.getByRole("status").textContent, /by hand/);
  });

  it("is all there with reduced motion, with nothing to skip", () => {
    setMedia(REDUCED_MOTION, true);
    render(<Terminal steps={steps} copy={false} />);
    assert.deepEqual(turns(), all);
    assert.equal(screen.queryByRole("button"), null);
  });

  it("stays at its end when the app draws again, and takes fewer steps", () => {
    const { rerender, unmount } = render(<Terminal steps={steps} title="~/house" id="x" className="mine" />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    rerender(<Terminal steps={steps.map((step) => ({ ...step }))} title="~/house" />);
    assert.deepEqual(turns(), all);
    rerender(<Terminal steps={[]} title="~/house" id="x" className="mine" />);
    assert.deepEqual(turns(), ["now"]);
    assert.ok(document.querySelector("figure#x.mine.anwyn-terminal"));
    assert.ok(screen.getByRole("figure", { name: "~/house" }));
    unmount();
    assertClean();
  });
});
