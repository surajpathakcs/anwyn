import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Activity } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { resetStubs } from "../../test/stubs";
import { Upload } from "./index";
import type { UploadTools } from "./types";

const file = (name: string): File => new File(["abc"], name, { type: "text/plain" });
const choose = (files: File[]): void => {
  const input = document.querySelector("input");
  assert.ok(input);
  fireEvent.change(input, { target: { files } });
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

  it("sends each file once when uploads fail at once", async () => {
    const sent: string[] = [];
    const onUpload = (one: File): Promise<void> => {
      sent.push(one.name);
      throw new Error("no");
    };
    render(<Upload label="Files here" onUpload={onUpload} />);
    await act(async () => {
      choose(["a", "b", "c", "d", "e"].map((name) => file(`${name}.txt`)));
      await Promise.resolve();
    });
    assert.deepEqual(sent.sort(), ["a.txt", "b.txt", "c.txt", "d.txt", "e.txt"]);
  });

  it("offers another try for what was aborted while it was hidden", () => {
    const onUpload = (): Promise<void> => new Promise(() => undefined);
    const view = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Upload label="Files here" onUpload={onUpload} />
      </Activity>
    );
    const { rerender } = render(view("visible"));
    choose([file("a.txt")]);
    rerender(view("hidden"));
    rerender(view("visible"));
    assert.equal(tiles()[0].dataset.status, "failed");
  });

  it("clears what was said before another try", async () => {
    let tries = 0;
    const onUpload = (): Promise<void> => (tries++ ? new Promise(() => undefined) : Promise.reject(new Error("no")));
    render(<Upload label="Files here" onUpload={onUpload} />);
    await act(async () => {
      choose([file("a.txt")]);
      await Promise.resolve();
    });
    assert.match(screen.getByRole("status").textContent, /Didn’t upload/);
    fireEvent.click(screen.getByRole("button", { name: "Try again: a.txt" }));
    assert.equal(screen.getByRole("status").textContent, "");
  });

  it("leaves a drop alone when the caller prevents it", () => {
    render(<Upload label="Files here" onUpload={() => Promise.resolve()} onDrop={(e) => e.preventDefault()} />);
    fireEvent.drop(screen.getByText("Files here"), {
      dataTransfer: { types: ["Files"], files: [file("a.txt")] },
    });
    assert.equal(tiles().length, 0);
  });

  it("says why a file was refused", () => {
    render(<Upload label="Files here" accept="image/*" onUpload={() => Promise.resolve()} />);
    choose([file("a.txt")]);
    assert.equal(tiles()[0].dataset.status, "refused");
    assert.match(screen.getByRole("status").textContent, /a\.txt: Not a kind we take/);
  });

  it("tells its form once it holds the files, and not of what it refused", () => {
    render(
      <form>
        <Upload label="Files here" name="files" accept=".txt" onUpload={() => new Promise(() => undefined)} />
      </form>,
    );
    const heard = hear();
    choose([file("a.pdf")]);
    assert.equal(heard.length, 0);
    choose([file("a.txt")]);
    assert.equal(heard.length, 1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel: a.txt" }));
    assert.equal(heard.length, 2);
  });
});
