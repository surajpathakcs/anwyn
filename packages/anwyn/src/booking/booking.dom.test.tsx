import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Booking, type BookingChoice } from "./index";

// Far ahead, so that none of them is ever past.
const slots = ["2097-03-05T09:00:00Z", "2097-03-05T11:00:00Z", "2097-03-19T20:00:00Z"];
const focused = (): HTMLElement => document.activeElement as HTMLElement;
const day = (date: number): HTMLElement =>
  screen.getByRole("button", { name: new RegExp(` ${date} March 2097`), hidden: true });
const press = (name: string | RegExp): void => void fireEvent.click(screen.getByRole("button", { name }));
const said = (): string => document.querySelector("[aria-live]")?.textContent ?? "";

function mount(onBook: (choice: BookingChoice) => Promise<void>) {
  return render(
    <StrictMode>
      <Booking
        slots={slots}
        duration={30}
        title="Introductory call"
        timeZone="UTC"
        locale="en-GB"
        month="2097-03"
        onBook={onBook}
      >
        <input name="name" aria-label="Name" />
      </Booking>
    </StrictMode>,
  );
}

describe("Booking", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("goes the whole way by keyboard", async () => {
    const seen: BookingChoice[] = [];
    mount((choice) => {
      seen.push(choice);
      return Promise.resolve();
    });
    const stops = document.querySelectorAll('[role="grid"] [tabindex="0"]');
    assert.equal(stops.length, 1);
    act(() => day(5).focus());
    fireEvent.keyDown(focused(), { key: "ArrowDown" });
    assert.ok(focused() === day(12));
    fireEvent.keyDown(focused(), { key: "ArrowUp" });
    // A button's Enter and Space arrive as a click.
    fireEvent.click(focused());
    assert.ok(focused().classList.contains("anwyn-book-date"));
    assert.equal(day(5).closest('[role="gridcell"]')?.getAttribute("aria-selected"), "true");
    assert.equal(document.querySelectorAll('[role="row"][inert]').length, 4);
    press(/Back to the month/);
    assert.ok(focused() === day(5));
    fireEvent.click(focused());
    press("11:00");
    assert.equal(focused().textContent, "Introductory call");
    press("Change");
    assert.equal(focused().textContent, "11:00");
    fireEvent.click(focused());
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ailsa" } });
    press("Confirm");
    await waitFor(() => assert.equal(said(), "Booked"));
    assert.equal(seen.length, 1);
    assert.equal(seen[0].start, "2097-03-05T11:00:00Z");
    assert.equal(seen[0].end, "2097-03-05T11:30:00Z");
    assert.equal(seen[0].data.get("name"), "Ailsa");
    assert.ok(focused().textContent.startsWith("Booked"));
  });

  it("keeps what was typed when the time has gone", async () => {
    let calls = 0;
    mount(() => {
      calls++;
      return Promise.reject(new Error("gone"));
    });
    fireEvent.click(day(5));
    press("09:00");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ailsa" } });
    press("Confirm");
    fireEvent.click(screen.getByRole("button", { name: "Booking…" }));
    await waitFor(() => assert.match(said(), /just gone/));
    assert.equal(calls, 1);
    assert.ok(screen.queryByRole("button", { name: "09:00" }) === null);
    press("11:00");
    assert.equal(screen.getByLabelText<HTMLInputElement>("Name").value, "Ailsa");
  });

  it("keeps the instant when the zone changes", () => {
    mount(() => Promise.resolve());
    fireEvent.click(day(19));
    press("20:00");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "Asia/Tokyo" } });
    assert.ok(screen.getByText("05:00 to 05:30"));
    assert.ok(screen.getByText(/Wednesday,? 20 March 2097/, { selector: "form p" }));
    press("Change");
    assert.ok(screen.getByRole("button", { name: "05:00" }));
  });

  it("goes back to the month when it is changed from outside", () => {
    const booking = (month: string) => (
      <Booking
        slots={slots}
        duration={30}
        title="Call"
        timeZone="UTC"
        locale="en-GB"
        month={month}
        onBook={() => Promise.resolve()}
      />
    );
    const view = render(booking("2097-03"));
    fireEvent.click(day(5));
    view.rerender(booking("2097-04"));
    assert.equal(document.querySelector(".anwyn-book")?.getAttribute("data-anwyn-step"), "month");
    assert.ok(screen.getByRole("grid", { name: "April 2097" }));
    // The times stay for the fold to close over, out of reach.
    assert.ok(screen.getByRole("button", { name: "09:00", hidden: true }).closest("[inert]"));
  });

  it("leaves nothing behind", async () => {
    const view = mount(() => new Promise(() => undefined));
    fireEvent.click(day(5));
    press("09:00");
    press("Confirm");
    view.unmount();
    await act(() => Promise.resolve());
    assertClean();
  });
});
