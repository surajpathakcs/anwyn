import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { act, cleanup, fireEvent, render, type RenderResult } from "@testing-library/react";
import { Questions } from "./questions";
import type { Answers, Question } from "./types";

afterEach(cleanup);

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
    many: true,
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
    assert.equal(document.activeElement, view.getByRole("radio", { name: "The Loft", checked: true }));
    key("Enter");
    assert.match(title(view), /Anything else/);
    key("2");
    key("1");
    key("1");
    key("Backspace");
    assert.ok(view.getByRole("radio", { name: "The Loft", checked: true }));
    key("Enter");
    assert.ok(view.getByRole("checkbox", { name: "Dog towels", checked: true }));
    key("3");
    const words = view.getByRole("textbox");
    assert.equal(document.activeElement, words);
    fireEvent.change(words, { target: { value: "A late key" } });
    key("Backspace"); // there are words to take back first
    assert.match(title(view), /Anything else/);
    key("Enter");
    assert.equal(title(view), "Your answers");
    assert.ok(view.getByText("Dog towels, A late key"));
    key("Enter");
    await settle();
    assert.deepEqual(done, [{ room: ["loft"], extras: ["towels", "A late key"] }]);
    assert.equal(title(view), "Sent");
    assert.equal(document.activeElement.textContent, "Sent");
  });

  it("doesn't go on without an answer, unless there needn't be one", () => {
    const view = render(<Questions items={items} onDone={() => assert.fail()} />);
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    assert.equal(view.getByRole("alert").textContent, "Choose an answer first.");
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    assert.equal(view.getByRole("alert").textContent, "");
    fireEvent.click(view.getByRole("button", { name: "Next" }));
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
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    fireEvent.click(view.getByRole("button", { name: "Leave it" }));
    fireEvent.click(view.getByRole("button", { name: /Which room/ }));
    fireEvent.click(view.getByRole("radio", { name: "The Loft" }));
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    const send = view.getByRole("button", { name: "Send" });
    fireEvent.click(send);
    fireEvent.click(send);
    assert.equal(tries, 1);
    await settle();
    assert.match(view.getByRole("alert").textContent, /didn’t get through/);
    assert.ok(view.getByText("The Loft"));
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    await settle();
    assert.equal(title(view), "Sent");
  });

  it("stays with its question as others come and go, and sends one at once", async () => {
    const done: Answers[] = [];
    const show = (of: Question[]) => <Questions items={of} onDone={(answers) => done.push(answers)} />;
    const view = render(show(items));
    fireEvent.click(view.getByRole("radio", { name: "The Byre" }));
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    view.rerender(show([items[1]]));
    assert.match(title(view), /Anything else/);
    view.rerender(show([items[0]]));
    assert.match(title(view), /Which room/);
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    await settle();
    assert.deepEqual(done, [{ room: ["byre"] }]);
  });
});
