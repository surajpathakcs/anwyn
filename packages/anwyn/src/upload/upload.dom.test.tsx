import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Upload } from "./index";
import type { UploadTools } from "./types";

const file = (name: string): File => new File(["abc"], name, { type: "text/plain" });
const choose = (files: File[]): void => {
  fireEvent.change(document.querySelector("input")!, { target: { files } });
};
const tiles = (): HTMLElement[] => screen.queryAllByRole("listitem");

describe("Upload", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("sends three at once, and offers another try after a failure", async () => {
    const sent: { name: string; done: () => void; fail: () => void }[] = [];
    const onUpload = (one: File): Promise<void> =>
      new Promise((done, fail) => sent.push({ name: one.name, done, fail: () => fail(new Error("no")) }));
    render(<Upload label="Files here" onUpload={onUpload} />);
    choose(["a", "b", "c", "d"].map((name) => file(`${name}.txt`)));
    assert.equal(sent.length, 3);
    await act(async () => {
      sent[0].fail();
      await Promise.resolve();
    });
    assert.equal(sent.length, 4);
    assert.equal(tiles()[0].dataset.status, "failed");
    fireEvent.click(screen.getByRole("button", { name: "Try again: a.txt" }));
    assert.equal(tiles()[0].dataset.status, "waiting");
    await act(async () => {
      sent[1].done();
      await Promise.resolve();
    });
    assert.equal(sent[4].name, "a.txt");
    assert.equal(tiles()[1].dataset.status, "done");
  });

  it("aborts on cancel and moves the focus on", () => {
    const signals: AbortSignal[] = [];
    const onUpload = (_: File, { signal }: UploadTools): Promise<void> => {
      signals.push(signal);
      return new Promise(() => undefined);
    };
    render(<Upload label="Files here" onUpload={onUpload} />);
    choose([file("a.txt"), file("b.txt")]);
    fireEvent.click(screen.getByRole("button", { name: "Cancel: a.txt" }));
    assert.ok(signals[0].aborted);
    assert.equal(tiles().length, 1);
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Cancel: b.txt" }));
  });

  it("says why a file was refused", () => {
    render(<Upload label="Files here" accept="image/*" onUpload={() => Promise.resolve()} />);
    choose([file("a.txt")]);
    assert.equal(tiles()[0].dataset.status, "refused");
    assert.match(screen.getByRole("status").textContent, /a\.txt: Not a kind we take/);
  });
});
