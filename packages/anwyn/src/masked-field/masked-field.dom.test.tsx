import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { NumberField } from "../fields";
import { Form } from "../form";
import { TagField } from "../tag-field";
import { MaskedField, type MaskedFieldProps } from "./index";

const box = (): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox");
/** Puts `text` in as a browser does, and tells of it with the caret at the end or at `caret`. */
const type = (text: string, caret = text.length, inputType = "insertText"): void => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box(), text);
  box().setSelectionRange(caret, caret);
  fireEvent(box(), new window.InputEvent("input", { bubbles: true, inputType }));
};
const sent = (): string | undefined => document.querySelector<HTMLSelectElement>("select[name]")?.value;

describe("MaskedField", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("writes what's typed into the mask, tells of it, and cleans up", async () => {
    const seen: unknown[] = [];
    const ref = createRef<HTMLInputElement>();
    const { unmount, container } = render(
      <StrictMode>
        <MaskedField
          ref={ref}
          className="mine"
          label="Sort code"
          name="sort"
          mask="99-99-99"
          onValueChange={(plain, about) => seen.push([plain, about.shown, about.complete])}
        />
      </StrictMode>,
    );
    assert.ok(ref.current === screen.getByLabelText("Sort code"));
    assert.ok(container.querySelector(".anwyn-masked.mine"));
    box().focus();
    type("1");
    type("12");
    type("123");
    assert.equal(box().value, "12-3");
    assert.equal(box().selectionStart, 4);
    type("12 34 56");
    assert.deepEqual(seen.at(-1), ["123456", "12-34-56", true]);
    assert.equal(sent(), "123456");
    assert.equal(box().inputMode, "numeric");
    unmount();
    // jsdom tells of a moved caret a little later.
    await new Promise((later) => setTimeout(later, 5));
    assertClean();
  });

  it("refuses with a word for those who can't see it, and doesn't tell the app", () => {
    let told = 0;
    render(<MaskedField label="Code" mask="99" defaultValue="1" onValueChange={() => told++} />);
    box().focus();
    type("1x");
    assert.equal(box().value, "1");
    assert.equal(box().selectionStart, 1);
    assert.ok(screen.getByText("x doesn't fit here"));
    assert.equal(told, 0);
  });

  it("undoes a run of typing at once, and does it again", () => {
    render(<MaskedField label="Code" mask="99-99" />);
    box().focus();
    type("1");
    type("12");
    type("123");
    type("12-", 3, "deleteContentBackward");
    fireEvent.keyDown(box(), { key: "z", ctrlKey: true });
    assert.equal(box().value, "12-3");
    fireEvent.keyDown(box(), { key: "z", ctrlKey: true });
    assert.equal(box().value, "");
    fireEvent.keyDown(box(), { key: "y", ctrlKey: true });
    fireEvent.keyDown(box(), { key: "Z", metaKey: true, shiftKey: true });
    assert.equal(box().value, "12");
  });

  it("stays as the app says, and may be changed by it on the way", () => {
    const { unmount } = render(<MaskedField label="Code" mask="99-99" value="12" />);
    type("123");
    assert.equal(box().value, "12");
    unmount();
    function Upper(props: MaskedFieldProps) {
      const [value, setValue] = useState("");
      return <MaskedField {...props} value={value} onValueChange={(plain) => setValue(plain.toUpperCase())} />;
    }
    render(<Upper label="Code" mask="aa-99" />);
    box().focus();
    type("a");
    type("Ab");
    type("xAB", 1);
    assert.equal(box().value, "AB", "it's full, so the rest stays");
    type("AB1");
    assert.equal(box().value, "AB-1");
  });

  it("leaves the text alone while it's being composed, though plain letters count at once", () => {
    render(<MaskedField label="Code" name="code" mask="aa-99" />);
    box().focus();
    const compose = (text: string): void => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box(), text);
      fireEvent(box(), new window.InputEvent("input", { bubbles: true, isComposing: true }));
    };
    compose("ab1");
    assert.equal(box().value, "ab1");
    assert.equal(sent(), "ab1");
    compose("ab1２");
    assert.equal(sent(), "ab1");
    fireEvent.compositionEnd(box());
    assert.equal(box().value, "ab-12");
    fireEvent.keyDown(box(), { key: "z", ctrlKey: true });
    assert.equal(box().value, "");
  });

  it("one press undoes a composed word, though our marks went in after it", () => {
    render(<MaskedField label="Code" mask="aa-99" />);
    box().focus();
    for (const text of ["a", "ab", "ab1"]) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box(), text);
      fireEvent(box(), new window.InputEvent("input", { bubbles: true, isComposing: true }));
    }
    fireEvent.compositionEnd(box());
    assert.equal(box().value, "ab-1");
    fireEvent.keyDown(box(), { key: "z", ctrlKey: true });
    assert.equal(box().value, "");
  });

  it("erasing by the word goes past our marks too", () => {
    render(<MaskedField label="Code" mask="99-99" defaultValue="1234" />);
    box().focus();
    type("1234", 2, "deleteWordForward");
    assert.equal(box().value, "12-4");
    type("124", 2, "deleteWordBackward");
    assert.equal(box().value, "14");
  });

  it("the app may read what's pasted, and one that begins as the old did is still a whole one", () => {
    const read = (text: string): string => text.replace(/(\d)\D*20(\d\d)\s*$/, "$1/$2");
    render(<MaskedField label="Expiry" mask="99/99" pad read={read} />);
    const paste = (text: string): void => {
      box().setSelectionRange(0, box().value.length);
      fireEvent(box(), new window.InputEvent("beforeinput", { bubbles: true, inputType: "insertFromPaste" }));
      type(text, text.length, "insertFromPaste");
    };
    box().focus();
    for (const [text, shown] of [
      ["12/20", "12/20"],
      ["12/2027", "12/27"],
      ["1/27", "01/27"],
      ["1/2028", "01/28"],
      ["12/345", "01/28"],
    ]) {
      paste(text);
      assert.equal(box().value, shown, text);
    }
    assert.ok(screen.getByText("12/345 doesn't fit here"));
  });

  it("a Form that remembers never keeps a secret", async () => {
    sessionStorage.clear();
    render(
      <Form remember="secrets" onSubmit={() => undefined}>
        <MaskedField label="Card" name="card" mask="9999" autoComplete="cc-number" />
        <MaskedField label="Once" name="once" mask="9999" autoComplete="one-time-code" />
        <MaskedField label="Off" name="off" mask="9999" autoComplete="off" />
        <MaskedField label="Plain" name="plain" mask="9999" />
        <NumberField label="Pin" name="pin" autoComplete="off" />
        <TagField label="Tags" name="tags" autoComplete="off" />
      </Form>,
    );
    for (const label of ["Card", "Once", "Off", "Plain", "Pin"]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: "1234" } });
      fireEvent.blur(screen.getByLabelText(label));
    }
    fireEvent.change(screen.getByLabelText("Tags"), { target: { value: "1234" } });
    fireEvent.keyDown(screen.getByLabelText("Tags"), { key: "Enter" });
    assert.equal(document.querySelectorAll('select[name="tags"] option').length, 1);
    await new Promise((later) => setTimeout(later, 600));
    const kept = JSON.parse(sessionStorage.getItem("anwyn-form:secrets") ?? "{}") as object;
    assert.deepEqual(Object.keys(kept), ["plain"]);
  });

  it("in a form: told once of each change, required, unfinished, reset", () => {
    render(
      <form>
        <MaskedField label="Code" name="code" mask="99-99" defaultValue="12" submit="shown" required />
      </form>,
    );
    const heard = hear();
    type("12-34");
    assert.deepEqual(heard, ["code=12-34"]);
    assert.equal(box().validationMessage, "");
    type("12-3");
    assert.equal(box().validationMessage, "This isn't finished yet.");
    type("");
    assert.equal(box().validationMessage, "Please fill in this field.");
    fireEvent.reset(box().form ?? box());
    assert.equal(box().value, "12");
    assert.equal(heard.length, 3);
  });
});
