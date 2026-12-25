import assert from "node:assert/strict";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { TimePicker } from "./index";

const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox", { name: "Supper" });
const sent = (): string => document.querySelector<HTMLSelectElement>('select[name="supper"]')?.value ?? "?";
const opener = (): HTMLElement => screen.getByRole("button", { name: "Choose time: Supper" });
const type = (text: string): void => {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.blur(input());
};
/** jsdom won't focus inside a popover: the browser test checks that the focus goes there. */
const roving = (): HTMLElement => document.querySelector<HTMLElement>("[data-anwyn-roving]") ?? document.body;
const settle = (): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, 0)));

describe("time picker", () => {
  before(() => {
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props and ref to the root, and tidies what is typed", () => {
    const ref = createRef<HTMLDivElement>();
    const seen: string[] = [];
    render(
      <StrictMode>
        <TimePicker
          ref={ref}
          className="c"
          data-x="1"
          label="Supper"
          name="supper"
          onValueChange={(v) => seen.push(v)}
        />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-time c");
    assert.equal(ref.current.dataset.x, "1");
    type("7.30pm");
    assert.equal(input().value, "19:30");
    assert.equal(sent(), "19:30");
    type("soon");
    assert.equal(input().value, "soon");
    assert.equal(sent(), "19:30");
    assert.equal(input().validationMessage, "That doesn't read as a time");
    assert.equal(input().getAttribute("aria-invalid"), "true");
    type("");
    assert.deepEqual(seen, ["19:30", ""]);
    assert.equal(input().validity.valid, true);
  });

  it("holds a plain form back, takes the focus, and is reset", async () => {
    render(
      <form>
        <TimePicker label="Supper" name="supper" required min="18:00" max="21:00" />
      </form>,
    );
    const form = document.querySelector("form") ?? document.createElement("form");
    act(() => void form.checkValidity());
    assert.equal(document.activeElement, input());
    assert.ok(screen.getByText("Please choose a time"));
    type("22:00");
    assert.equal(input().validationMessage, "Choose a time from 18:00 to 21:00");
    type("7");
    assert.equal(sent(), "19:00");
    assert.equal(form.checkValidity(), true);
    act(() => form.reset());
    await settle();
    assert.equal(input().value, "");
    assert.equal(sent(), "");
  });

  it("is left out by a disabled fieldset", () => {
    render(
      <form>
        <fieldset disabled>
          <TimePicker label="Supper" name="supper" required defaultValue="19:00" />
        </fieldset>
      </form>,
    );
    assert.equal(input().matches(":disabled"), true);
    assert.equal(opener().matches(":disabled"), true);
    assert.equal(new FormData(document.querySelector("form") ?? document.createElement("form")).has("supper"), false);
  });

  it("opens at the value, is walked by keys, and gives the focus back", async () => {
    render(
      <StrictMode>
        <TimePicker label="Supper" name="supper" defaultValue="19:30" step={30} />
      </StrictMode>,
    );
    fireEvent.click(opener());
    assert.equal(roving().textContent, "19:30");
    fireEvent.keyDown(roving(), { key: "ArrowDown" });
    fireEvent.click(roving());
    assert.equal(sent(), "20:00");
    assert.ok(document.activeElement === opener());
    await settle();
    assert.equal(screen.queryByRole("dialog", { hidden: true }), null);
    fireEvent.click(opener());
    fireEvent.keyDown(screen.getByRole("dialog", { hidden: true }), { key: "Escape" });
    assert.ok(document.activeElement === opener());
  });

  it("keeps the focus when it is turned off while open", async () => {
    let off = (): void => undefined;
    function Off() {
      const [disabled, setDisabled] = useState(false);
      off = () => setDisabled(true);
      return <TimePicker label="Supper" disabled={disabled} />;
    }
    render(<Off />);
    fireEvent.click(opener());
    opener().focus();
    act(() => off());
    await settle();
    assert.equal(document.activeElement?.classList.contains("anwyn-time"), true);
  });

  it("leaves nothing behind", async () => {
    const view = render(<TimePicker label="Supper" />);
    fireEvent.click(opener());
    view.unmount();
    await settle();
    assertClean();
  });

  it("judges what is being typed at once, and reads it when the form is sent", () => {
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <TimePicker label="Supper" name="supper" defaultValue="18:00" />
      </form>,
    );
    fireEvent.change(input(), { target: { value: "soon" } });
    assert.equal(input().validationMessage, "That doesn't read as a time");
    assert.equal(input().getAttribute("aria-invalid"), null);
    fireEvent.change(input(), { target: { value: "7.30pm" } });
    assert.equal(input().validity.valid, true);
    assert.equal(sent(), "18:00");
    fireEvent.submit(document.querySelector("form") ?? document.body);
    assert.equal(sent(), "19:30");
    assert.equal(input().value, "19:30");
  });
});
