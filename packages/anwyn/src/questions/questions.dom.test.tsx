import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { act, cleanup, fireEvent, render, type RenderResult } from "@testing-library/react";
import { Questions } from "./questions";
import type { Answers, Question } from "./types";

afterEach(cleanup);

/** The app answers, and the answer comes in. */
const arrive = (answer: () => void): Promise<void> =>
  act(() => {
    answer();
    return Promise.resolve();
  });

// A view that has just appeared takes no press on the way on, so the tests let time pass.
let later = 0;
const real = performance.now.bind(performance);
mock.method(performance, "now", () => real() + later);
const rest = (): void => void (later += 500);

const items: Question[] = [
  {
    id: "room",
    title: "Which room?",
    options: [
      { value: "byre", label: "The Byre" },
      { value: "loft", label: "The Loft" },
    ],
  },
  {
    id: "extras",
    title: "Anything else?",
    multiple: true,
    other: true,
    optional: true,
    options: [
      { value: "soup", label: "Soup" },
      { value: "towels", label: "Dog towels" },
    ],
  },
];
const key = (name: string): void => void fireEvent.keyDown(document.activeElement ?? document.body, { key: name });
const settle = (): Promise<void> => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
const title = (view: RenderResult): string =>
  view.container.querySelector("legend, .anwyn-questions-title")?.textContent ?? "";

describe("Questions", () => {
  it("is answered by keys alone, there and back without losing any", async () => {
    const done: Answers[] = [];
    const view = render(<Questions items={items} onDone={(answers) => done.push(answers)} />);
    view.getByRole("radio", { name: "The Byre" }).focus();
    key("2");
    assert.ok(document.activeElement === view.getByRole("radio", { name: "The Loft", checked: true }));
    rest();
    key("Enter");
    assert.match(title(view), /Anything else/);
    key("2");
    key("1");
    key("1");
    key("Backspace");
    assert.ok(view.getByRole("radio", { name: "The Loft", checked: true }));
    rest();
    key("Enter");
    assert.ok(view.getByRole("checkbox", { name: "Dog towels", checked: true }));
    key("3");
    const words = view.getByRole("textbox");
    assert.ok(document.activeElement === words);
    fireEvent.change(words, { target: { value: "A late key" } });
    key("Backspace"); // there are words to take back first
    assert.match(title(view), /Anything else/);
    rest();
    key("Enter");
    assert.equal(title(view), "Your answers");
    assert.ok(view.getByText("Dog towels, A late key"));
    rest();
    key("Enter");
    await settle();
    assert.deepEqual(done, [{ room: ["loft"], extras: ["towels", "A late key"] }]);
    assert.equal(title(view), "Sent");
    assert.equal(document.activeElement.textContent, "Sent");
  });

  it("doesn't go on without an answer, unless there needn't be one", () => {
    const view = render(<Questions items={items} onDone={() => assert.fail()} />);
    rest();
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    assert.equal(view.getByRole("alert").textContent, "Choose an answer first.");
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    assert.equal(view.getByRole("alert").textContent, "");
    rest();
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Leave it" }));
    assert.ok(view.getByText("No answer"));
  });

  it("changes one from the summary and comes straight back, and keeps all when sending fails", async () => {
    let tries = 0;
    const view = render(
      <Questions
        items={items}
        onDone={() => (++tries === 1 ? Promise.reject(new Error("offline")) : Promise.resolve())}
      />,
    );
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Leave it" }));
    fireEvent.click(view.getByRole("button", { name: /Which room/ }));
    fireEvent.click(view.getByRole("radio", { name: "The Loft" }));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    rest();
    const send = view.getByRole("button", { name: "Send" });
    rest();
    fireEvent.click(send);
    fireEvent.click(send);
    assert.equal(tries, 1);
    await settle();
    assert.match(view.getByRole("alert").textContent, /didn’t get through/);
    assert.ok(view.getByText("The Loft"));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    await settle();
    assert.equal(title(view), "Sent");
  });

  it("stays with its question as others come and go, and sends one at once", async () => {
    const done: Answers[] = [];
    const show = (of: Question[]) => <Questions items={of} onDone={(answers) => done.push(answers)} />;
    const view = render(show(items));
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    rest();
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    view.rerender(show([items[1]]));
    assert.match(title(view), /Anything else/);
    view.rerender(show([items[0]]));
    assert.match(title(view), /Which room/);
    rest();
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    await settle();
    assert.deepEqual(done, [{ room: ["byre"] }]);
  });

  it("takes no press on the way on from a view that has just appeared", () => {
    let skips = 0;
    const view = render(<Questions items={items} onDone={() => assert.fail()} onSkip={() => skips++} />);
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    fireEvent.click(view.getByRole("button", { name: "Leave it" }));
    fireEvent.click(view.getByRole("button", { name: "Skip all" }));
    assert.match(title(view), /Anything else/);
    assert.equal(skips, 0);
    assert.equal(view.getByRole("button", { name: "Leave it" }).getAttribute("aria-disabled"), null);
    fireEvent.click(view.getByRole("button", { name: "Back" })); // going back works at once
    assert.match(title(view), /Which room/);
  });

  it("gives the focus to the question shown when the app takes away what had it", () => {
    const show = (of: Question[]) => <Questions items={of} onDone={() => assert.fail()} />;
    const view = render(show(items));
    view.getByRole("radio", { name: "The Loft" }).focus();
    view.rerender(show([{ ...items[0], options: [items[0].options[0]] }, items[1]]));
    assert.ok(document.activeElement === view.getByRole("radio", { name: "The Byre" }));
    view.rerender(show([items[1]]));
    assert.ok(document.activeElement === view.getByRole("checkbox", { name: "Soup" }));
    view.rerender(show([]));
    assert.ok(document.activeElement === view.getByRole("group"));
    view.rerender(show(items));
    assert.ok(document.activeElement.matches("input"));
    // Outside, it's left where it is.
    act(() => (document.activeElement as HTMLElement).blur());
    view.rerender(show([items[1]]));
    assert.ok(document.activeElement === document.body);
  });

  it("offers to try again when nothing is heard, and counts one answer once", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    const sends: { take: () => void; lose: () => void }[] = [];
    const view = render(
      <Questions
        items={[items[0]]}
        onDone={() =>
          new Promise((take, lose) => sends.push({ take: () => take(null), lose: () => lose(new Error("offline")) }))
        }
      />,
    );
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    act(() => mock.timers.tick(8000));
    assert.match(view.getByRole("alert").textContent, /Still sending/);
    fireEvent.click(view.getByRole("button", { name: "Try again" }));
    assert.equal(sends.length, 2);
    // The one given up may not say it was lost, but may say it arrived.
    await arrive(sends[0].lose);
    assert.ok(view.getByRole("button", { name: "Sending" }));
    act(() => mock.timers.tick(8000));
    fireEvent.click(view.getByRole("radio", { name: "The Loft" }));
    await arrive(sends[1].take); // they've changed their answer since
    assert.ok(view.getByRole("button", { name: "Send" }));
    mock.timers.reset();
  });
});
