import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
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
    fireEvent.keyDown(box(), { key: "z", ctrlKey: true });
    assert.equal(box().value, "");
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
