import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { Form } from "../form";
import { PhoneField } from "./index";

const box = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>("Phone");
const button = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>("button");
/** Puts `text` in as a browser does, and tells of it with the caret at the end. */
const type = (text: string): void => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box(), text);
  box().setSelectionRange(text.length, text.length);
  fireEvent(box(), new window.InputEvent("input", { bubbles: true, inputType: "insertText" }));
};
const sent = (): string | undefined => document.querySelector<HTMLSelectElement>("select[name]")?.value;

describe("PhoneField", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom hides a popover and has no way to show it, and nothing hidden takes the focus.
    const style = document.createElement("style");
    style.textContent = "[popover] { display: block }";
    document.head.replaceChildren(style);
  });
  afterEach(cleanup);

  it("spaces the number, tells of it, drops the 0 when it's left, and cleans up", async () => {
    const seen: unknown[] = [];
    const ref = createRef<HTMLInputElement>();
    const { unmount, container } = render(
      <StrictMode>
        <PhoneField
          ref={ref}
          className="mine"
          label="Phone"
          name="phone"
          country="GB"
          onValueChange={(value, about) => seen.push([value, about.country, about.complete])}
        />
      </StrictMode>,
    );
    assert.ok(ref.current === box());
    assert.ok(container.querySelector(".anwyn-phone.mine"));
    act(() => box().focus());
    type("0");
    type("07");
    type("07400123456");
    assert.equal(box().value, "07400 123456");
    assert.deepEqual(seen.at(-1), ["+447400123456", "GB", true]);
    act(() => box().blur());
    assert.equal(box().value, "7400 123456");
    assert.equal(sent(), "+447400123456");
    assert.equal(seen.length, 2);
    unmount();
    // jsdom tells of a moved caret a little later.
    await new Promise((later) => setTimeout(later, 5));
    assertClean();
  });

  it("the browser may fill it in, with any country's number", () => {
    render(<PhoneField label="Phone" name="phone" country="GB" />);
    type("+4722123456");
    assert.equal(button().getAttribute("aria-label"), "Country: Norway +47");
    assert.equal(box().value, "22 12 34 56");
    assert.ok(screen.getByText("Country: Norway +47"), "said, since nobody sees it change");
    type("07400123456");
    assert.equal(sent(), "+4707400123456", "a Norwegian field takes it as it is");
  });

  it("opens the list, finds a country and goes on to the number", () => {
    render(
      <StrictMode>
        <form>
          <PhoneField label="Phone" name="phone" country="GB" favourites={["NO"]} defaultValue="+447400123456" />
        </form>
      </StrictMode>,
    );
    const heard = hear();
    fireEvent.click(button());
    const search = screen.getByLabelText<HTMLInputElement>("Name or code");
    assert.ok(document.activeElement === search);
    assert.equal(screen.getAllByRole("option", { hidden: true })[0].textContent, "NONorway+47");
    assert.match(search.getAttribute("aria-activedescendant") ?? "", /-GB$/);
    fireEvent.change(search, { target: { value: "ice" } });
    fireEvent.keyDown(search, { key: "ArrowDown" });
    fireEvent.keyDown(search, { key: "ArrowUp" });
    fireEvent.keyDown(search, { key: "Enter" });
    assert.ok(document.activeElement === box());
    assert.equal(button().getAttribute("aria-label"), "Country: Iceland +354");
    assert.deepEqual(heard, ["phone=+3547400123456"]);
    assert.equal(screen.queryByLabelText("Name or code"), null);
  });

  it("Escape and Tab leave the list as they should", () => {
    render(<PhoneField label="Phone" country="GB" />);
    fireEvent.keyDown(button(), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByLabelText("Name or code"), { key: "Escape" });
    assert.ok(document.activeElement === button());
    fireEvent.click(button());
    fireEvent.keyDown(screen.getByLabelText("Name or code"), { key: "Tab" });
    assert.ok(document.activeElement === box());
  });

  it("stays as the app says", () => {
    const { rerender } = render(<PhoneField label="Phone" value="+447400123456" />);
    type("7400 1234567");
    assert.equal(box().value, "7400 123456");
    rerender(<PhoneField label="Phone" value="+4722123456" />);
    assert.equal(box().value, "22 12 34 56");
    rerender(<PhoneField label="Phone" value="" />);
    assert.equal(box().value, "");
    assert.equal(button().getAttribute("aria-label"), "Country: Norway +47");
  });

  it("a Form that remembers doesn't keep one the app calls a secret", async () => {
    sessionStorage.clear();
    render(
      <Form remember="phones" onSubmit={() => undefined}>
        <PhoneField label="Phone" name="phone" country="GB" autoComplete="off" />
        <input aria-label="Other" name="other" />
      </Form>,
    );
    type("7400123456");
    fireEvent.change(screen.getByLabelText("Other"), { target: { value: "kept" } });
    await new Promise((later) => setTimeout(later, 600));
    const kept = JSON.stringify(Object.entries(sessionStorage));
    assert.match(kept, /kept/);
    assert.doesNotMatch(kept, /7400/);
  });

  it("in a form: required, unfinished, too long, from elsewhere, reset", () => {
    render(
      <form>
        <PhoneField label="Phone" name="phone" countries={["GB", "NO"]} defaultValue="+447400123456" required />
      </form>,
    );
    assert.equal(box().validationMessage, "");
    type("");
    assert.equal(box().validationMessage, "Please fill in this field.");
    type("7400");
    assert.equal(box().validationMessage, "This number isn't complete.");
    type("740012345678");
    assert.equal(box().validationMessage, "This number is too long.");
    type("+33612345678");
    assert.equal(box().value, "+33 6 12 34 56 78");
    assert.equal(box().validationMessage, "Numbers from there can't be used here.");
    fireEvent.reset(box().form ?? box());
    assert.equal(sent(), "+447400123456");
    assert.equal(button().textContent, "GB");
  });
});
