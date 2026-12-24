// What happens to the focus, and to what's held, when the page or the app changes underneath.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { useEffect, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs, setMedia } from "../../test/stubs";
import { EventCalendar, type CalendarEvent, type EventCalendarProps } from "./index";

const boiler: CalendarEvent = {
  id: "boiler",
  title: "Boiler",
  start: "2026-12-24T10:30",
  end: "2026-12-24T12:00",
};
const guests = (count: number): CalendarEvent[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `g${i}`,
    title: `Guest ${i}`,
    start: "2026-12-24T10:00",
    end: "2026-12-24T11:00",
  }));

let set: (events: CalendarEvent[]) => void;

/** Keeps its events, and lets a test change them from outside as an app would. */
function Desk({ first = [boiler], ...props }: { first?: CalendarEvent[] } & Partial<EventCalendarProps>) {
  const [events, setEvents] = useState(first);
  useEffect(() => {
    set = (next) => {
      act(() => {
        setEvents(next);
      });
    };
  }, []);
  return (
    <EventCalendar
      label="The desk"
      locale="en-GB"
      defaultDate="2026-12-24"
      defaultView="week"
      events={events}
      onMove={(event, change) => {
        setEvents((now) => now.map((one) => (one.id === event.id ? { ...one, ...change } : one)));
      }}
      {...props}
    />
  );
}

const event = (title: string): HTMLElement => screen.getByRole("button", { name: new RegExp(`^${title}`) });
const focused = (): HTMLElement => document.activeElement as HTMLElement;
const named = (): string => focused().getAttribute("aria-label") ?? focused().textContent;
const key = (pressed: string, more: object = {}): boolean => fireEvent.keyDown(focused(), { key: pressed, ...more });
const heard = (): string => screen.getByRole("status").textContent;
const focus = (el: HTMLElement): void => act(() => el.focus());
const chosen = (): string | null => document.querySelector(".anwyn-cal")?.getAttribute("data-view") ?? null;
const inTheAir = (): number => document.querySelector(".anwyn-cal-layer")?.childElementCount ?? -1;

function drag(title: string): void {
  fireEvent.pointerDown(event(title), { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 30, clientY: 10 });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 31, clientY: 11 });
}

describe("EventCalendar, underneath a change", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("goes from an empty time to the event made there, at once or later", () => {
    const made: string[] = [];
    let now = [boiler];
    render(
      <Desk
        onCreate={(span) => {
          made.push(span.start);
          now = [...now, { id: `n${made.length}`, title: `New ${made.length}`, ...span }];
          if (made.length === 1) set(now);
        }}
      />,
    );
    focus(event("Boiler"));
    key("ArrowUp");
    key("Enter");
    assert.match(named(), /^New 1, .*10:00/);
    key("ArrowUp");
    key("Enter");
    assert.match(named(), /, free$/);
    set(now);
    assert.match(named(), /^New 2, /);
  });

  it("goes to the nearest when the focused one is taken away, and leaves the focus alone elsewhere", () => {
    render(<Desk first={[boiler, ...guests(1)]} />);
    focus(event("Boiler"));
    set(guests(1));
    assert.match(named(), /^Guest 0/);
    focus(screen.getByRole("button", { name: "Later" }));
    set([boiler]);
    assert.equal(named(), "Later");
  });

  it("goes along into the day that's opened", () => {
    render(<Desk first={guests(9)} defaultView="month" />);
    focus(screen.getByRole("button", { name: /^6 more on/ }));
    key("Enter");
    assert.equal(chosen(), "day");
    assert.match(named(), /^Guest 0/);
  });

  it("goes along from a date to the list when there's no view of a day", () => {
    render(<Desk defaultView="month" views={["month", "list"]} />);
    focus(screen.getByRole("button", { name: /^Thursday,? 24 December$/ }));
    key("Enter");
    assert.equal(chosen(), "list");
    assert.match(named(), /^Thursday,? 24 December$/);
  });

  it("shows the rest of a day where it is when a month is all there is", () => {
    render(<Desk first={guests(9)} defaultView="month" views={["month"]} />);
    assert.equal(document.querySelectorAll(".anwyn-cal-date[data-open]").length, 0);
    assert.equal(screen.queryByRole("button", { name: /^Thursday,? 24 December$/ }), null);
    focus(screen.getByRole("button", { name: /^6 more on/ }));
    key("Enter");
    assert.equal(chosen(), "month");
    assert.equal(screen.getAllByRole("button", { name: /^Guest/ }).length, 9);
    assert.match(named(), /^Guest 3/);
    fireEvent.click(screen.getByRole("button", { name: "Later" }));
    fireEvent.click(screen.getByRole("button", { name: "Earlier" }));
    fireEvent.click(screen.getByRole("button", { name: /^6 more on/ }));
    assert.equal(screen.getAllByRole("button", { name: /^Guest/ }).length, 9);
  });

  it("keeps an event in sight that's carried by key into a full day", () => {
    render(
      <Desk
        first={[...guests(9), { ...boiler, start: "2026-12-23T18:00", end: "2026-12-23T19:00" }]}
        defaultView="month"
      />,
    );
    focus(event("Boiler"));
    key(" ");
    key("ArrowRight");
    assert.match(named(), /^Boiler, .*24 December/);
    key("ArrowRight");
    assert.match(named(), /^Boiler, .*25 December/);
  });

  it("stays on the page while any of a long event is in sight, and escape goes back to it", () => {
    const stay = { id: "stay", title: "The Okafors", start: "2026-12-17", end: "2026-12-29" };
    const dates: string[] = [];
    render(<Desk first={[stay]} onDateChange={(date) => dates.push(date)} />);
    focus(event("The Okafors"));
    key(" ");
    key("ArrowLeft");
    assert.equal(dates.length, 0);
    assert.match(named(), /^The Okafors, .*16 December/);
    for (let i = 0; i < 7; i++) key("ArrowLeft");
    assert.deepEqual(dates, ["2026-12-20"]);
    assert.match(named(), /^The Okafors, .*9 December/);
    key("Escape");
    assert.equal(dates.at(-1), "2026-12-24");
    assert.match(named(), /^The Okafors, .*17 December/);
  });

  it("takes an app that throws for one that refuses, and lets its error be seen", () => {
    const seen = mock.method(globalThis, "reportError", () => undefined);
    const full = new Error("full");
    render(
      <Desk
        onMove={() => {
          throw full;
        }}
      />,
    );
    focus(event("Boiler"));
    key(" ");
    key("ArrowDown");
    key(" ");
    assert.match(heard(), /^It couldn't be moved: Boiler, .*10:30/);
    assert.match(named(), /^Boiler, .*10:30/);
    drag("Boiler");
    assert.equal(inTheAir(), 1);
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 31, clientY: 11 });
    assert.equal(inTheAir(), 0);
    assert.equal(document.querySelectorAll("[data-anwyn-away]").length, 0);
    assert.ok(seen.mock.callCount() >= 1 && seen.mock.calls.every((call) => call.arguments[0] === full));
    seen.mock.restore();
  });

  it("just lets go of an event the app took away", () => {
    const moved: string[] = [];
    render(
      <Desk
        first={[boiler, ...guests(1)]}
        onMove={(one) => {
          moved.push(one.id);
        }}
      />,
    );
    drag("Boiler");
    set(guests(1));
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 60, clientY: 90 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 60, clientY: 90 });
    assert.equal(inTheAir(), 0);
    assert.deepEqual([moved, heard()], [[], ""]);

    set([boiler]);
    focus(event("Boiler"));
    key(" ");
    key("ArrowDown");
    const said = heard();
    set(guests(1));
    assert.match(named(), /^Guest 0/);
    key(" ");
    set([boiler]);
    assert.deepEqual(moved, []);
    assert.doesNotMatch(heard(), /^Put down: Boiler/);
    assert.match(said, /10:45/);
    assert.match(event("Boiler").getAttribute("aria-label") ?? "", /10:30/);
    assert.equal(document.querySelectorAll("[data-anwyn-lifted]").length, 0);
  });
});
