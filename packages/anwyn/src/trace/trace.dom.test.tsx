import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { Trace } from "./trace";
import type { TraceStep } from "./types";

afterEach(cleanup);

const look: TraceStep = { id: "1", title: "Looking at the week", state: "running" };
const book: TraceStep = { id: "2", title: "Book the Byre", state: "asking" };
const settle = (): Promise<void> => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("Trace", () => {
  it("opens for a step that asks, and tells the app", () => {
    const heard: boolean[] = [];
    const view = render(<Trace steps={[look]} onOpenChange={(open) => heard.push(open)} />);
    const line = (): HTMLElement => view.getByRole("button", { expanded: heard.at(-1) ?? false });
    assert.ok(line());
    view.rerender(<Trace steps={[{ ...look, state: "done" }, book]} onOpenChange={(open) => heard.push(open)} />);
    assert.deepEqual(heard, [true]);
    // Closed by the reader, it stays closed for the same question.
    fireEvent.click(line());
    view.rerender(
      <Trace steps={[{ ...look, state: "done" }, { ...book }]} onOpenChange={(open) => heard.push(open)} />,
    );
    assert.deepEqual(heard, [true, false]);
  });

  it("says allowed only once it's taken, and comes back if it isn't", async () => {
    const asked: [string, boolean][] = [];
    let settleIt: { take: () => void; lose: () => void } | undefined;
    const decide = (id: string, allow: boolean): Promise<void> => {
      asked.push([id, allow]);
      return new Promise((take, lose) => (settleIt = { take, lose: () => lose(new Error("offline")) }));
    };
    const view = render(<Trace steps={[book]} onDecide={decide} />);
    const allow = view.getByRole("button", { name: "Allow" });
    allow.focus();
    fireEvent.click(allow);
    fireEvent.click(allow);
    assert.deepEqual(asked, [["2", true]]);
    assert.equal(view.queryByText("Allowed"), null);
    settleIt?.lose();
    await settle();
    assert.match(view.getByRole("alert").textContent, /didn’t get through/);
    assert.equal(document.activeElement, allow);

    fireEvent.click(view.getByRole("button", { name: "Don’t" }));
    settleIt?.take();
    await settle();
    assert.ok(view.getByText("Not allowed"));
    assert.equal(document.activeElement, view.getByRole("button", { expanded: true }));
  });

  it("survives an answer that throws at once", async () => {
    const view = render(
      <Trace
        steps={[book]}
        onDecide={() => {
          throw new Error("no");
        }}
      />,
    );
    fireEvent.click(view.getByRole("button", { name: "Allow" }));
    await settle();
    assert.notEqual(view.getByRole("alert").textContent, "");
  });

  it("keeps the focus when the step it was on goes on, or goes away", () => {
    const view = render(<Trace steps={[look, book]} />);
    view.getByRole("button", { name: "Allow" }).focus();
    view.rerender(<Trace steps={[look, { ...book, state: "running" }]} />);
    assert.equal(document.activeElement, view.getByRole("button", { expanded: true }));
    view.rerender(<Trace steps={[look, { ...book, id: "3" }]} />);
    view.getByRole("button", { name: "Allow" }).focus();
    view.rerender(<Trace steps={[look]} />);
    assert.equal(document.activeElement, view.getByRole("button", { expanded: true }));
  });

  it("rolls to a sum at the end, and reads that out", async () => {
    const view = render(<Trace steps={[look]} />);
    const region = (): string => view.container.querySelector('[aria-live="polite"]')?.textContent ?? "";
    assert.equal(region(), "");
    view.rerender(<Trace steps={[{ ...look, state: "done", from: new Date(0), to: new Date(3000) }]} />);
    await waitFor(() => assert.equal(region(), "1 step. 3 s"), { timeout: 3000 });
  });
});
