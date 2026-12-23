import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Code } from "./index";

const files = [
  { name: "a.tsx", code: "const a = 1;" },
  { name: "a.css", code: "a { color: red }" },
];
const lines = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(".anwyn-code-line"));
const shown = (): string[] =>
  lines()
    .filter((line) => !line.hidden)
    .map((line) => line.textContent.trimEnd());
const ids = (): (string | undefined)[] => lines().map((line) => line.dataset.anwynLine);

/** Stands in for the clipboard, or its refusal. */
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
const pressCopy = (): Promise<void> =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await Promise.resolve();
  });

describe("Code", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("keeps the lines that stayed when the code changes, and only those", () => {
    const { rerender } = render(<Code lang="ts" code={"one();\ntwo();\nthree();"} />, { wrapper: StrictMode });
    const [one, two, three] = ids();
    const nodes = lines();
    rerender(<Code lang="ts" code={"one();\nnew1();\n  two();\nthree();"} />);
    assert.deepEqual([ids()[0], ids()[2], ids()[3]], [one, two, three]);
    assert.ok(!([one, two, three] as (string | undefined)[]).includes(ids()[1]));
    assert.equal(lines()[3], nodes[2]);
    assert.deepEqual(shown(), ["one();", "new1();", "  two();", "three();"]);
  });

  it("opens files by press and by key, and says so", () => {
    const opened: string[] = [];
    render(<Code files={files} onFileChange={(name) => opened.push(name)} />);
    assert.deepEqual(shown(), ["const a = 1;"]);
    fireEvent.click(screen.getByRole("tab", { name: "a.css" }));
    assert.deepEqual(shown(), ["a { color: red }"]);
    fireEvent.keyDown(screen.getByRole("tab", { name: "a.css" }), { key: "ArrowRight" });
    assert.ok(document.activeElement === screen.getByRole("tab", { name: "a.tsx" }));
    assert.deepEqual(opened, ["a.css", "a.tsx"]);
    assert.ok(screen.getByRole("tabpanel", { name: "a.tsx" }));
  });

  it("copies the whole text, also what's folded, and says so", async () => {
    const copied = clipboard();
    render(<Code code={"\r\none\r\ntwo\r\nthree\n"} lines={1} />);
    assert.deepEqual(shown(), ["one"]);
    await pressCopy();
    assert.deepEqual(copied, ["one\ntwo\nthree"]);
    assert.equal(screen.getByRole("status").textContent, "Copied");
  });

  it("selects the code when the browser won't copy", async () => {
    clipboard(true);
    render(<Code code="npm i anwyn" />);
    await pressCopy();
    assert.equal(window.getSelection()?.toString(), "npm i anwyn");
    assert.match(screen.getByRole("status").textContent, /^Selected/);
  });

  it("folds and unfolds", () => {
    render(<Code code={"1\n2\n3\n4"} lines={2} labels={{ more: (n) => `All ${n}` }} />);
    fireEvent.click(screen.getByRole("button", { name: "All 4" }));
    assert.deepEqual(shown(), ["1", "2", "3", "4"]);
    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    assert.deepEqual(shown(), ["1", "2"]);
  });

  it("quiets the lines out of focus, marks a diff, and takes tokens", () => {
    const { rerender } = render(<Code code={"1\n2\n3"} focus="2, 9" />);
    assert.deepEqual(
      lines().map((line) => line.dataset.quiet),
      ["", undefined, ""],
    );
    rerender(<Code lang="diff" code={"--- a\n-old\n+new\n same"} />);
    assert.deepEqual(
      lines().map((line) => line.dataset.change),
      [undefined, "removed", "added", undefined],
    );
    rerender(<Code tokens={[[{ text: "fn", kind: "keyword" }, { text: " main" }]]} />);
    assert.deepEqual(shown(), ["fn main"]);
    assert.equal(document.querySelector('[data-kind="keyword"]')?.textContent, "fn");
  });

  it("has nothing to copy when empty, and cleans up", () => {
    const { unmount } = render(<Code code="" name="empty.txt" />);
    assert.equal(lines().length, 1);
    assert.ok(screen.getByRole<HTMLButtonElement>("button", { name: "Copy" }).disabled);
    unmount();
    assertClean();
  });
});
