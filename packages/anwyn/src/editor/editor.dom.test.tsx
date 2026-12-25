import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Editor, type EditorProps } from "./index";

const text = (): HTMLElement => screen.getByRole("textbox", { name: "Letter" });
const tools = (): (string | null)[] => screen.queryAllByRole("button").map((el) => el.getAttribute("aria-label"));
/** What the browser says before it does something. */
const ask = (inputType: string, data?: string): void => {
  act(() => {
    text().dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType, data }));
  });
};
const caretAt = (node: Node, offset: number): void => {
  act(() => {
    document.getSelection()?.collapse(node, offset);
    document.dispatchEvent(new window.Event("selectionchange"));
  });
};
const start = (props: Partial<EditorProps> = {}): ReturnType<typeof render> => {
  const view = render(
    <StrictMode>
      <Editor label="Letter" {...props} />
    </StrictMode>,
  );
  if (!props.disabled) act(() => text().focus());
  return view;
};

describe("Editor", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    InputEvent.prototype.getTargetRanges = () => [];
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    window.scrollBy = () => undefined;
  });
  afterEach(async () => {
    cleanup();
    // jsdom looks after the focus and the selection a frame later.
    await new Promise((resolve) => setTimeout(resolve, 30));
    assertClean();
  });

  it("says nothing of its own accord, however the app writes its HTML", () => {
    const heard: string[] = [];
    const onValueChange = (html: string): void => void heard.push(html);
    const { rerender } = render(<Editor label="Letter" value="<b>a</b>" onValueChange={onValueChange} />);
    rerender(<Editor label="Letter" value="<b>a</b>" onValueChange={onValueChange} />);
    assert.equal(text().innerHTML, "<p><strong>a</strong></p>");
    rerender(<Editor label="Letter" value="<h1>b</h1>" onValueChange={onValueChange} />);
    assert.equal(text().innerHTML, "<h2>b</h2>");
    rerender(<Editor label="Letter" value="" onValueChange={onValueChange} />);
    assert.equal(text().innerHTML, "<p><br></p>");
    assert.deepEqual(heard, []);
  });

  it("an app that does nothing with what it hears keeps its text", async () => {
    const heard: string[] = [];
    start({ value: "<b>a</b>", onValueChange: (html) => void heard.push(html) });
    caretAt(text().querySelector("strong")?.firstChild ?? text(), 1);
    ask("insertText", "bc");
    assert.deepEqual(heard, ["<p><strong>abc</strong></p>"]);
    // It may only be slow, so it has a second.
    await waitFor(() => assert.equal(text().innerHTML, "<p><strong>a</strong></p>"), { timeout: 3000 });
  });

  it("the app's own change can be undone, and the app hears of that", () => {
    const heard: string[] = [];
    const props = { label: "Letter", onValueChange: (html: string) => void heard.push(html) };
    const { rerender } = render(<Editor {...props} value="<p>a</p>" />);
    act(() => text().focus());
    rerender(<Editor {...props} value="<p>b</p>" />);
    assert.deepEqual(heard, []);
    ask("historyUndo");
    assert.equal(text().innerHTML, "<p>a</p>");
    assert.deepEqual(heard, ["<p>a</p>"]);
  });

  it("when less is allowed later, what isn't any more becomes plain", () => {
    const start = "<h2>a</h2><p><strong>b</strong></p>";
    const { rerender } = render(<Editor label="Letter" defaultValue={start} name="letter" />);
    rerender(<Editor label="Letter" defaultValue={start} name="letter" allow={["bold"]} />);
    assert.equal(text().innerHTML, "<p>a</p><p><strong>b</strong></p>");
    assert.equal(document.querySelector("select")?.value, "<p>a</p><p><strong>b</strong></p>");
  });

  it("empty where something has to be written, it says so in its own words until something is", () => {
    render(
      <form>
        <Editor label="Letter" name="letter" required labels={{ required: "Say something" }} />
        <button type="reset">Start again</button>
      </form>,
    );
    const form = document.querySelector("form");
    const field = document.querySelector("select");
    assert.equal(field?.validationMessage, "Say something");
    assert.equal(text().getAttribute("aria-invalid"), null);
    act(() => void form?.reportValidity());
    assert.equal(document.activeElement, text());
    assert.equal(text().getAttribute("aria-invalid"), "true");
    assert.ok(screen.getByText("Say something"));
    ask("insertText", "ab");
    assert.equal(text().getAttribute("aria-invalid"), null);
    assert.equal(field.validationMessage, "");
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    assert.equal(text().getAttribute("aria-invalid"), null);
  });

  it("an app that throws loses nothing", () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent): void => {
      event.preventDefault();
      errors.push(event.error);
    };
    window.addEventListener("error", onError);
    start({
      onValueChange: () => {
        throw new Error("no");
      },
    });
    ask("insertText", "ab");
    ask("insertText", "cd");
    window.removeEventListener("error", onError);
    assert.equal(text().innerHTML, "<p>abcd</p>");
    assert.equal(errors.length, 2);
  });

  it("the tools are those of what's allowed, with one stop for Tab", () => {
    start({ allow: ["bold", "link", "bullets"], labels: { bold: "Fett" } });
    assert.deepEqual(tools(), ["Fett", "Link", "Bulleted list", "Undo", "Redo"]);
    assert.equal(screen.getAllByRole("button").filter((el) => el.tabIndex === 0).length, 1);
    ask("formatItalic");
    ask("insertText", "ab");
    assert.equal(text().innerHTML, "<p>ab</p>");
    ask("formatBold");
    ask("insertText", "cd");
    assert.equal(text().innerHTML, "<p>ab<strong>cd</strong></p>");
    assert.equal(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled"), null);
    ask("historyUndo");
    assert.equal(text().innerHTML, "<p>ab</p>");
    ask("historyRedo");
    assert.equal(text().innerHTML, "<p>ab<strong>cd</strong></p>");
  });

  it("props go where they belong", () => {
    const ref = createRef<HTMLDivElement>();
    start({ ref, id: "x", className: "mine", dir: "rtl", hint: "Short", "aria-describedby": "more", required: true });
    assert.equal(ref.current?.id, "x");
    assert.ok(ref.current.matches(".anwyn-editor.mine[dir=rtl]"));
    assert.equal(text().getAttribute("aria-describedby"), "more x-hint");
    assert.equal(text().getAttribute("aria-required"), "true");
  });

  it("an error is tied to the text", () => {
    start({ error: "Too short", id: "x" });
    assert.equal(text().getAttribute("aria-invalid"), "true");
    assert.equal(text().getAttribute("aria-describedby"), "x-error");
    assert.ok(screen.getByText("Too short"));
  });

  it("a reset tells the app, and there's nothing left to undo", () => {
    const heard: string[] = [];
    const Form = () => {
      const [value, setValue] = useState("<p>first</p>");
      return (
        <form>
          <Editor
            label="Letter"
            value={value}
            defaultValue="<p>first</p>"
            onValueChange={(html) => {
              heard.push(html);
              setValue(html);
            }}
          />
          <button type="reset">Start again</button>
        </form>
      );
    };
    render(<Form />);
    act(() => text().focus());
    ask("insertText", "ab");
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    assert.deepEqual(heard, ["<p>abfirst</p>", "<p>first</p>"]);
    assert.equal(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled"), "true");
  });

  it("disabled, nothing in it can be pressed or changed", () => {
    start({ disabled: true, defaultValue: "<p>a</p>" });
    assert.equal(text().getAttribute("contenteditable"), "false");
    assert.equal(text().getAttribute("aria-disabled"), "true");
    assert.ok(screen.getAllByRole("button").every((el) => el.matches(":disabled")));
    ask("insertText", "bc");
    assert.equal(text().innerHTML, "<p>a</p>");
  });
});
