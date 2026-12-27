import assert from "node:assert/strict";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { Calendar, DatePicker, DateRangePicker } from "./index";

const day = (name: string): HTMLElement =>
  // jsdom takes a popover for hidden even when it's shown.
  screen.getByRole("button", { name: new RegExp(`\\b${name} 2027`), hidden: true });
const input = (name: string): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox", { name });
const hidden = (name: string): string => document.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value ?? "?";
const type = (name: string, text: string): void => {
  fireEvent.change(input(name), { target: { value: text } });
  fireEvent.blur(input(name));
};

describe("date picker", () => {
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
        <DatePicker
          ref={ref}
          className="c"
          data-x="1"
          label="Sailing"
          name="ferry"
          min="2027-01-01"
          onValueChange={(value) => seen.push(value)}
        />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-date anwyn-date-picker c");
    assert.equal(ref.current.dataset.x, "1");
    type("Sailing", "3/1/27");
    assert.equal(input("Sailing").value, "3 Jan 2027");
    assert.equal(hidden("ferry"), "2027-01-03");
    type("Sailing", "soon");
    assert.equal(input("Sailing").value, "soon");
    assert.equal(input("Sailing").getAttribute("aria-invalid"), "true");
    assert.equal(input("Sailing").validity.valid, false);
    type("Sailing", "");
    assert.equal(hidden("ferry"), "");
    assert.equal(input("Sailing").validity.valid, true);
    assert.deepEqual(seen, ["2027-01-03", ""]);
  });

  it("opens a calendar, chooses from it and returns the focus", async () => {
    const { unmount } = render(<DatePicker label="Sailing" name="ferry" defaultValue="2027-01-03" />);
    const button = screen.getByRole("button", { name: "Choose date: Sailing" });
    fireEvent.click(button);
    assert.equal(document.querySelector('[role="dialog"]')?.getAttribute("aria-label"), "Choose date: Sailing");
    // jsdom won't focus inside a popover: the browser test checks that the focus goes there.
    assert.ok(document.querySelector("[data-anwyn-roving]") === day("3 January"));
    fireEvent.click(day("8 January"));
    assert.ok(document.activeElement === button);
    assert.equal(hidden("ferry"), "2027-01-08");
    await act(() => Promise.resolve());
    assert.equal(document.querySelector('[role="dialog"]'), null);
    fireEvent.click(button);
    fireEvent.keyDown(day("8 January"), { key: "Escape" });
    await act(() => Promise.resolve());
    assert.equal(document.querySelector('[role="dialog"]'), null);
    unmount();
    // jsdom sets a frame-long timer of its own when the focus moves.
    await new Promise((done) => setTimeout(done, 40));
    assertClean();
  });

  it("walks the grid by keys, across months, and by the month chooser", () => {
    render(<Calendar defaultValue="2027-01-31" />);
    const press = (key: string, shiftKey = false): void => {
      fireEvent.keyDown(document.activeElement ?? document.body, { key, shiftKey });
    };
    day("31 January").focus();
    press("ArrowRight");
    assert.ok(document.activeElement === day("1 February"));
    assert.ok(screen.getByRole("grid", { name: "February 2027" }));
    press("PageDown");
    assert.ok(document.activeElement === day("1 March"));
    press("Home");
    assert.ok(document.activeElement === day("1 March"));
    assert.equal(document.querySelectorAll('.anwyn-date-day[tabindex="0"]').length, 1);
    fireEvent.click(screen.getByRole("button", { name: "March 2027, choose month and year" }));
    fireEvent.click(screen.getByRole("button", { name: "Jul" }));
    assert.ok(screen.getByRole("grid", { name: "July 2027" }));
    assert.ok(document.activeElement === day("1 July"));
  });

  it("chooses a range, past nothing that is taken", () => {
    const seen: string[] = [];
    render(
      <DateRangePicker
        label="Stay"
        name="stay"
        defaultMonth="2027-01"
        minNights={2}
        isUnavailable={(value) => value === "2027-01-10"}
        noteOf={() => "£95"}
        onValueChange={({ from, to }) => seen.push(`${from} ${to}`)}
      />,
    );
    assert.ok(screen.getByRole("group", { name: "Stay" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose date: Stay" }));
    assert.equal(day("10 January").getAttribute("aria-disabled"), "true");
    assert.match(day("10 January").getAttribute("aria-label") ?? "", /unavailable/);
    fireEvent.click(day("8 January"));
    assert.equal(day("9 January").getAttribute("aria-disabled"), "true");
    // Past a taken night nothing moves, and it says why.
    fireEvent.click(day("14 January"));
    assert.ok(screen.getByText("10 Jan 2027 is unavailable, so end by then"));
    fireEvent.click(day("9 January"));
    assert.ok(screen.getByText("That's 1 night. The least is 2"));
    fireEvent.click(day("5 January"));
    fireEvent.click(day("8 January"));
    assert.deepEqual(seen, ["2027-01-08 ", "2027-01-05 ", "2027-01-05 2027-01-08"]);
    assert.equal(hidden("stay.from"), "2027-01-05");
    assert.equal(hidden("stay.to"), "2027-01-08");
    type("To", "12 jan 2027");
    assert.equal(input("To").getAttribute("aria-invalid"), "true");
    assert.equal(hidden("stay.to"), "2027-01-08");
  });

  it("won't let a form go without a required date, and goes back when it's reset", () => {
    render(
      <form>
        <DatePicker label="Sailing" name="ferry" required />
      </form>,
    );
    const form = document.querySelector("form");
    assert.ok(form);
    act(() => {
      assert.equal(form.checkValidity(), false);
    });
    assert.equal(input("Sailing").getAttribute("aria-invalid"), "true");
    type("Sailing", "3 jan 2027");
    assert.equal(form.checkValidity(), true);
    act(() => form.reset());
    assert.equal(hidden("ferry"), "");
  });

  it("stays where value says", () => {
    const { rerender } = render(<Calendar value="2027-01-03" />);
    fireEvent.click(day("8 January"));
    assert.equal(day("3 January").closest('[role="gridcell"]')?.getAttribute("aria-selected"), "true");
    rerender(<Calendar value="2027-05-04" />);
    assert.ok(screen.getByRole("grid", { name: "May 2027" }));
  });

  it("says which end of a required range is missing", () => {
    render(<DateRangePicker label="Stay" required />);
    assert.equal(input("From").validationMessage, "Choose the first day");
    assert.equal(input("To").validationMessage, "Choose the last day");
  });

  it("tells its form of a new day once it holds it, and not of a reset", () => {
    render(
      <StrictMode>
        <form>
          <DatePicker label="Sailing" name="ferry" required />
          <DateRangePicker label="Stay" name="stay" defaultValue={{ from: "2027-01-03", to: "2027-01-09" }} />
        </form>
      </StrictMode>,
    );
    const heard = hear();
    type("Sailing", "3/1/27");
    type("Sailing", "3/1/2027");
    type("To", "8/1/27");
    type("From", "12/1/27"); // later than the last day, which goes
    assert.deepEqual(heard, ["ferry=2027-01-03", "stay.to=2027-01-08", "stay.from=2027-01-12", "stay.to="]);
    act(() => document.querySelector("form")?.reset());
    assert.equal(hidden("stay.to"), "2027-01-09");
    assert.equal(input("Sailing").validationMessage, "Please choose a date");
    assert.equal(heard.length, 4);
  });
});
