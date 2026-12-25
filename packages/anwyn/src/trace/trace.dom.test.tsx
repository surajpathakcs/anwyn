import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { Trace } from "./trace";
import type { TraceStep } from "./types";

afterEach(cleanup);

/** The app answers, and the answer comes in. */
const arrive = (answer: () => void): Promise<void> =>
  act(() => {
    answer();
    return Promise.resolve();
  });

const look: TraceStep = { id: "1", title: "Looking at the week", state: "running" };
const book: TraceStep = { id: "2", title: "Book the Byre", state: "asking" };
const settle = (): Promise<void> => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("Trace", () => {
  it("opens for a step that asks, and tells the app", () => {
    const heard: boolean[] = [];
    const view = render(<Trace steps={[look]} onDecide={() => undefined} onOpenChange={(open) => heard.push(open)} />);
    const line = (): HTMLElement => view.getByRole("button", { expanded: heard.at(-1) ?? false });
    assert.ok(line());
    view.rerender(
      <Trace
        steps={[{ ...look, state: "done" }, book]}
        onDecide={() => undefined}
        onOpenChange={(open) => heard.push(open)}
      />,
    );
    assert.deepEqual(heard, [true]);
    // Closed by the reader, it stays closed for the same question.
    fireEvent.click(line());
    view.rerender(
      <Trace
        steps={[{ ...look, state: "done" }, { ...book }]}
        onDecide={() => undefined}
        onOpenChange={(open) => heard.push(open)}
      />,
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
    const yes = (): void => undefined;
    const view = render(<Trace steps={[look, book]} onDecide={yes} />);
    view.getByRole("button", { name: "Allow" }).focus();
    view.rerender(<Trace steps={[look, { ...book, state: "running" }]} onDecide={yes} />);
    assert.equal(document.activeElement, view.getByRole("button", { expanded: true }));
    view.rerender(<Trace steps={[look, { ...book, id: "3" }]} onDecide={yes} />);
    view.getByRole("button", { name: "Allow" }).focus();
    view.rerender(<Trace steps={[look]} onDecide={yes} />);
    assert.equal(document.activeElement, view.getByRole("button", { expanded: true }));
  });

  it("rolls to a sum at the end, and reads that out", async () => {
    const view = render(<Trace steps={[look]} />);
    const region = (): string => view.container.querySelector('[aria-live="polite"]')?.textContent ?? "";
    assert.equal(region(), "");
    view.rerender(<Trace steps={[{ ...look, state: "done", from: new Date(0), to: new Date(3000) }]} />);
    await waitFor(() => assert.equal(region(), "1 step. 3 s"), { timeout: 3000 });
  });

  it("asks again when what it asked about changes, and lets no press on its way answer that", async () => {
    let later = 0;
    const real = performance.now.bind(performance);
    const clock = mock.method(performance, "now", () => real() + later);
    const asked: boolean[] = [];
    const take: (() => void)[] = [];
    const show = (step: Partial<TraceStep>) => (
      <Trace
        steps={[{ ...book, ...step }]}
        onDecide={(_, allow) => {
          asked.push(allow);
          return new Promise<void>((done) => take.push(done));
        }}
      />
    );
    const view = render(show({ input: { to: "mum" } }));
    const allow = (): void => void fireEvent.click(view.getByRole("button", { name: "Allow" }));
    allow();
    await arrive(take[0]);
    assert.ok(view.getByText("Allowed"));
    view.rerender(show({ input: { to: "mum" } })); // the same, made anew
    assert.ok(view.getByText("Allowed"));
    view.rerender(show({ title: "Delete the mailbox", input: { to: "mum" } }));
    assert.equal(view.queryByText("Allowed"), null);
    allow();
    assert.equal(asked.length, 1);
    later += 500;
    allow();
    assert.equal(asked.length, 2);
    // Changed while it's on its way: the answer to the old one says nothing about this one.
    view.rerender(show({ title: "Delete the mailbox", input: { all: true } }));
    await arrive(take[1]);
    assert.equal(view.queryByText("Allowed"), null);
    assert.ok(view.getByRole("button", { name: "Allow" }));
    clock.mock.restore();
  });

  it("lets them try again or change their mind when nothing is heard", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    const take: (() => void)[] = [];
    const view = render(<Trace steps={[book]} onDecide={() => new Promise<void>((done) => take.push(done))} />);
    fireEvent.click(view.getByRole("button", { name: "Allow" }));
    act(() => mock.timers.tick(8000));
    assert.match(view.getByRole("alert").textContent, /Still sending/);
    fireEvent.click(view.getByRole("button", { name: "Don’t" }));
    assert.equal(take.length, 2);
    await arrive(take[0]); // the yes they've given up
    assert.equal(view.queryByText("Allowed"), null);
    await arrive(take[1]);
    assert.ok(view.getByText("Not allowed"));
    mock.timers.reset();
  });

  it("has no buttons when nobody takes the answer, and says why", () => {
    const warn = mock.method(console, "warn", () => undefined);
    const view = render(<Trace steps={[book]} />);
    assert.equal(view.queryByRole("button", { name: "Allow" }), null);
    assert.match(String(warn.mock.calls[0]?.arguments[0]), /onDecide/);
    warn.mock.restore();
  });

  it("keeps the focus when every step is taken away while the answer is sent", () => {
    const never = (): Promise<void> => new Promise(() => undefined);
    const view = render(<Trace steps={[book]} onDecide={never} />);
    const allow = view.getByRole("button", { name: "Allow" });
    allow.focus();
    fireEvent.click(allow);
    view.rerender(<Trace steps={[]} onDecide={never} />);
    assert.equal(document.activeElement, view.getByRole("group"));
    view.rerender(<Trace steps={[look]} onDecide={never} />);
    assert.equal(document.activeElement, view.getByRole("button"));
  });
});
