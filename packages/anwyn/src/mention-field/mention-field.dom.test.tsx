import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { MentionField, type MentionFieldProps, type MentionOption } from "./index";

const PEOPLE: MentionOption[] = [
  { id: "p1", name: "Ailsa Munro", detail: "Room 2" },
  { id: "p2", name: "Elif Aydın" },
  { id: "p3", name: "Una Vaz" },
];
const area = (): HTMLTextAreaElement => screen.getByLabelText("Note", { selector: "textarea" });
const rows = (): string[] => screen.queryAllByRole("option", { hidden: true }).map((row) => row.textContent);
const chosen = (): string | undefined => screen.queryByRole("option", { selected: true, hidden: true })?.textContent;
const list = (): string | null => area().getAttribute("aria-controls");
/** Puts text where the caret is, as the browser would. */
const type = (text: string, inputType = "insertText"): void => {
  const el = area();
  if (inputType === "insertText") fireEvent(el, new InputEvent("beforeinput", { bubbles: true, inputType }));
  const { selectionStart: from, selectionEnd: to, value } = el;
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(
    el,
    value.slice(0, from) + text + value.slice(to),
  );
  el.setSelectionRange(from + text.length, from + text.length);
  fireEvent(el, new InputEvent("input", { bubbles: true, inputType }));
};
/** What a Backspace does before anything is taken out. False if it was stopped. */
const erase = (inputType = "deleteContentBackward"): boolean =>
  fireEvent(area(), new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType }));
const start = (props: Partial<MentionFieldProps> = {}): void => {
  render(<MentionField label="Note" triggers={{ "@": PEOPLE }} {...props} />);
  act(() => area().focus());
  area().setSelectionRange(area().value.length, area().value.length);
};
/** With what a promise sets off. */
const settle = (what: () => void): Promise<void> =>
  act(async () => {
    what();
    await Promise.resolve();
  });
const selected = (): string => area().value.slice(area().selectionStart, area().selectionEnd);

describe("MentionField", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("gives the root its class and the text area the rest, and leaves nothing behind", async () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { container, unmount } = render(
      <StrictMode>
        <MentionField ref={ref} label="Note" className="c" maxLength={80} hint="Any" triggers={{ "@": PEOPLE }} />
      </StrictMode>,
    );
    assert.equal(container.firstElementChild?.className, "anwyn-mention c");
    assert.ok(ref.current === area());
    assert.equal(area().maxLength, 80);
    assert.match(area().getAttribute("aria-describedby") ?? "", /-hint$/);
    act(() => area().focus());
    type("@");
    assert.equal(rows().length, 3);
    unmount();
    // jsdom looks after the lost focus a frame later.
    await new Promise((then) => setTimeout(then, 40));
    assertClean();
  });

  it("writes a name with Enter, and tells of it", () => {
    const seen: Parameters<NonNullable<MentionFieldProps["onValueChange"]>>[] = [];
    start({ onValueChange: (...all) => seen.push(all) });
    type("Tea for @el");
    assert.equal(chosen(), "Elif Aydın");
    assert.equal(
      document.getElementById(area().getAttribute("aria-activedescendant") ?? "")?.textContent,
      "Elif Aydın",
    );
    assert.equal(fireEvent.keyDown(area(), { key: "Enter" }), false);
    assert.equal(area().value, "Tea for @Elif Aydın ");
    assert.deepEqual(seen.at(-1), ["Tea for @[Elif Aydın](p2) ", [{ trigger: "@", id: "p2", name: "Elif Aydın" }]]);
    assert.equal(list(), null);
    assert.equal(fireEvent.keyDown(area(), { key: "Enter" }), true);
  });

  it("goes round the list, and Escape closes nothing but that", () => {
    let outside = 0;
    render(
      <div onKeyDown={() => (outside += 1)}>
        <MentionField label="Note" triggers={{ "@": PEOPLE }} />
      </div>,
    );
    act(() => area().focus());
    type("@");
    fireEvent.keyDown(area(), { key: "ArrowUp" });
    assert.equal(chosen(), "Una Vaz");
    fireEvent.keyDown(area(), { key: "ArrowDown" });
    assert.equal(chosen(), "Ailsa MunroRoom 2");
    outside = 0;
    fireEvent.keyDown(area(), { key: "Escape" });
    assert.equal(outside, 0);
    assert.equal(list(), null);
    type("a");
    assert.equal(list(), null);
    type(" @");
    assert.notEqual(list(), null);
  });

  it("opens for nothing in an address, and leaves a key alone while a word is being composed", () => {
    start();
    type("una@");
    assert.equal(list(), null);
    type(" (@");
    assert.notEqual(list(), null);
    assert.equal(fireEvent.keyDown(area(), { key: "Enter", isComposing: true }), true);
    assert.notEqual(list(), null);
  });

  it("marks a whole name first, and only then lets it go", () => {
    start({ defaultValue: "Hi @[Una Vaz](p3)" });
    assert.equal(erase(), false);
    assert.equal(selected(), "@Una Vaz");
    assert.equal(erase(), true);
    area().setSelectionRange(3, 3);
    assert.equal(erase("deleteContentForward"), false);
    assert.equal(selected(), "@Una Vaz");
  });

  it("puts back a letter that a phone took out of a name, and marks the name", () => {
    start({ defaultValue: "Hi @[Una Vaz](p3)" });
    area().setSelectionRange(10, 11);
    type("", "deleteContentBackward");
    assert.equal(area().value, "Hi @Una Vaz");
    assert.equal(selected(), "@Una Vaz");
  });

  it("makes plain words of a name that's typed in, and a name again of what's undone", () => {
    let value = "";
    start({ defaultValue: "@[Una Vaz](p3)", onValueChange: (next) => (value = next) });
    area().setSelectionRange(4, 4);
    type("x");
    assert.equal(value, "@Unax Vaz");
    area().setSelectionRange(4, 5);
    type("", "historyUndo");
    assert.equal(value, "@[Una Vaz](p3)");
  });

  it("drops a late answer, says so when a search fails, and has another go", async () => {
    const asked: { query: string; signal: AbortSignal; yes: (all: MentionOption[]) => void; no: () => void }[] = [];
    const search = (query: string, signal: AbortSignal): Promise<MentionOption[]> =>
      new Promise((yes, no) => asked.push({ query, signal, yes, no: () => no(new Error("no")) }));
    start({ triggers: { "@": search } });
    type("@");
    assert.ok(screen.getByText("Looking…"));
    type("u");
    assert.equal(asked[0].signal.aborted, true);
    await settle(() => asked[1].yes([PEOPLE[2]]));
    await settle(() => asked[0].yes(PEOPLE));
    assert.deepEqual(rows(), ["Una Vaz"]);
    type("z");
    // The old list stays, but nobody in it is meant.
    assert.deepEqual(rows(), ["Una Vaz"]);
    assert.equal(chosen(), undefined);
    await settle(() => asked[2].no());
    assert.ok(screen.getByText("That didn't work."));
    fireEvent.keyDown(area(), { key: "Enter" });
    assert.equal(asked.length, 4);
    assert.equal(asked[3].query, "uz");
    await settle(() => asked[3].yes([]));
    assert.ok(screen.getByText("Nothing found"));
    await waitFor(() => assert.equal(document.querySelector("[aria-live]")?.textContent, "Nothing found"));
  });

  it("puts in no name that there's no room for, and says why", () => {
    start({ maxLength: 12 });
    type("Hello @una");
    fireEvent.keyDown(area(), { key: "Enter" });
    assert.equal(area().value, "Hello @una");
    const why = screen.getByText("No room for Una Vaz.");
    assert.ok(why.closest("[aria-live]"));
    assert.equal(area().getAttribute("aria-describedby"), why.id);
    // Room for the name, and not for a space after it.
    area().setSelectionRange(0, 6);
    type("abc ");
    assert.equal(area().getAttribute("aria-describedby"), null);
    area().setSelectionRange(4, 8);
    type("@un");
    fireEvent.keyDown(area(), { key: "Enter" });
    assert.equal(area().value, "abc @Una Vaz");
  });

  it("keeps a name that's cut and pasted, and takes words from elsewhere as words", () => {
    const seen: string[] = [];
    start({ defaultValue: "Hi @[Una Vaz](p3) x", onValueChange: (next) => seen.push(next) });
    const board = new Map<string, string>();
    const clipboardData = {
      setData: (kind: string, text: string) => board.set(kind, text),
      getData: (kind: string) => board.get(kind) ?? "",
    };
    area().setSelectionRange(3, 11);
    assert.equal(fireEvent.cut(area(), { clipboardData }), false);
    assert.equal(seen.at(-1), "Hi  x");
    assert.equal(board.get("text/plain"), "@Una Vaz");
    const paste = (): void => {
      fireEvent.paste(area(), { clipboardData });
      type(board.get("text/plain") ?? "", "insertFromPaste");
    };
    area().setSelectionRange(0, 0);
    paste();
    assert.equal(seen.at(-1), "@[Una Vaz](p3)Hi  x");
    assert.equal(list(), null);
    board.clear();
    board.set("text/plain", " @una");
    area().setSelectionRange(area().value.length, area().value.length);
    paste();
    assert.ok(seen.at(-1)?.endsWith("x @una"));
    assert.equal(list(), null);
  });

  it("opens no list for someone who changes the letters of a name", () => {
    start({ defaultValue: "@[Una Vaz](p3)" });
    area().setSelectionRange(3, 3);
    type("x");
    assert.equal(list(), null);
    type("y");
    assert.equal(list(), null);
    // Straight after it, it's another name that's being asked for.
    cleanup();
    start({ defaultValue: "@[Una](p9)", triggers: { "@": [{ id: "p8", name: "Unabel" }] } });
    type("b");
    assert.deepEqual(rows(), ["Unabel"]);
  });

  it("holds to what the app says", () => {
    function Held(): ReactElement {
      const [value, setValue] = useState("Hi @[Una Vaz](p3)");
      const take = (next: string): void => {
        if (!next.includes("x")) setValue(next);
      };
      return (
        <>
          <MentionField label="Note" triggers={{ "@": PEOPLE }} value={value} onValueChange={take} />
          <button onClick={() => setValue("Ask @[Elif Aydın](p2)")}>Other</button>
        </>
      );
    }
    render(<Held />);
    act(() => area().focus());
    area().setSelectionRange(2, 2);
    type("x");
    assert.equal(area().value, "Hi @Una Vaz");
    type("!");
    assert.equal(area().value, "Hi! @Una Vaz");
    fireEvent.click(screen.getByText("Other"));
    assert.equal(area().value, "Ask @Elif Aydın");
  });

  it("sends its value with the form, and starts again with it", () => {
    render(
      <form>
        <MentionField label="Note" name="note" defaultValue="@[Una Vaz](p3)" triggers={{ "@": PEOPLE }} />
      </form>,
    );
    const form = document.querySelector("form");
    assert.ok(form);
    act(() => area().focus());
    area().setSelectionRange(8, 8);
    type(" ok");
    assert.deepEqual(new FormData(form).getAll("note"), ["@[Una Vaz](p3) ok"]);
    act(() => form.reset());
    assert.equal(area().value, "@Una Vaz");
    assert.deepEqual(new FormData(form).getAll("note"), ["@[Una Vaz](p3)"]);
  });
});
