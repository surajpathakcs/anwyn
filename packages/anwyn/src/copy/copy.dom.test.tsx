import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Copy } from "./index";

const button = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>("button");
const said = (): string => screen.getByRole("status").textContent;
const press = (): Promise<void> =>
  act(() => {
    fireEvent.click(button());
    return Promise.resolve();
  });
let board: string[] = [];
const clipboard = (writeText: (text: string) => Promise<void>): void => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
};

describe("copy", () => {
  beforeEach(() => {
    resetStubs();
    board = [];
    clipboard((text) => {
      board.push(text);
      return Promise.resolve();
    });
  });
  afterEach(cleanup);

  it("passes props and ref to the root, copies, says so, and forgets when the value changes", async () => {
    const ref = createRef<HTMLSpanElement>();
    const view = render(
      <StrictMode>
        <Copy ref={ref} className="c" data-x="1" value="one" />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-copy c");
    assert.equal(ref.current.dataset.x, "1");
    button().focus();
    await press();
    assert.deepEqual(board, ["one"]);
    assert.equal(said(), "Copied");
    assert.ok(document.activeElement === button());
    view.rerender(
      <StrictMode>
        <Copy value="two" />
      </StrictMode>,
    );
    assert.equal(said(), "");
  });

  it("asks a function for it, and says when that throws, rejects or never answers", async () => {
    const view = render(<Copy value={() => Promise.resolve("fetched")} />);
    await press();
    assert.deepEqual(board, ["fetched"]);
    for (const value of [
      (): string => {
        throw new Error("no");
      },
      (): Promise<string> => Promise.reject(new Error("no")),
    ]) {
      view.rerender(<Copy value={value} />);
      await press();
      assert.equal(said(), "Couldn't get it. Try again.");
    }
    view.rerender(<Copy value={() => new Promise<string>(() => undefined)} />);
    mock.timers.enable({ apis: ["setTimeout"] });
    await press();
    assert.equal(button().getAttribute("aria-busy"), "true");
    await act(() => {
      mock.timers.tick(10_000);
      return Promise.resolve();
    });
    mock.timers.reset();
    assert.equal(said(), "Couldn't get it. Try again.");
    assert.equal(button().getAttribute("aria-busy"), null);
  });

  it("lays the text out selected when the browser won't, and gives the focus back", async () => {
    clipboard(() => Promise.reject(new Error("denied")));
    render(<Copy value="by hand" />);
    button().focus();
    await press();
    const area = screen.getByRole<HTMLTextAreaElement>("textbox", { hidden: true });
    assert.equal(area.value, "by hand");
    assert.equal(area.selectionEnd, 7);
    fireEvent.keyDown(area, { key: "Escape" });
    fireEvent.blur(area);
    await act(() => new Promise<void>((done) => setTimeout(done)));
    assert.equal(board.length, 0);
    assert.ok(document.activeElement === button());
  });
});
