import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, resize, setMedia } from "../../test/stubs";
import { EventCalendar, type CalendarEvent, type EventCalendarProps, type EventCalendarSpan } from "./index";

const start: CalendarEvent[] = [
  { id: "stay", title: "The Okafors", start: "2026-12-21", end: "2026-12-23" },
  { id: "breakfast", title: "Breakfast", start: "2026-12-22T08:00", end: "2026-12-22T09:30", note: "Six guests" },
  { id: "boiler", title: "Boiler visit", start: "2026-12-24T10:30", end: "2026-12-24T12:00" },
  { id: "loft", title: "Loft closed", start: "2026-12-25T09:00", end: "2026-12-25T10:00", locked: true },
];

type Moves = [id: string, change: EventCalendarSpan][];
interface HouseProps extends Partial<EventCalendarProps> {
  seen?: Moves;
  answer?: (change: EventCalendarSpan) => unknown;
  refuse?: boolean;
}

function House({ seen, answer, refuse, ...props }: HouseProps) {
  const [events, setEvents] = useState(start);
  return (
    <EventCalendar
      label="The house"
      locale="en-GB"
      defaultDate="2026-12-24"
      defaultView="week"
      events={events}
      onMove={(event, change) => {
        seen?.push([event.id, change]);
        if (answer) return answer(change);
        if (!refuse) setEvents((now) => now.map((one) => (one.id === event.id ? { ...one, ...change } : one)));
        return undefined;
      }}
      {...props}
    />
  );
}

const event = (title: string): HTMLElement => screen.getByRole("button", { name: new RegExp(`^${title}`) });
const focused = (): HTMLElement => document.activeElement as HTMLElement;
const key = (pressed: string, more: object = {}): boolean => fireEvent.keyDown(focused(), { key: pressed, ...more });
const heard = (): string => screen.getByRole("status").textContent;
const focus = (el: HTMLElement): void => act(() => el.focus());
const tabStops = (): number => screen.getByRole("application").querySelectorAll('[tabindex="0"]').length;

describe("EventCalendar", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("names an event by its title, day, times and note, and has one tab stop", () => {
    render(<House id="cal" className="mine" />);
    assert.match(event("Breakfast").getAttribute("aria-label") ?? "", /22 December, .*0?8:00 to .*0?9:30, Six guests$/);
    assert.match(event("The Okafors").getAttribute("aria-label") ?? "", /21 December to .*22 December$/);
    assert.equal(tabStops(), 1);
    const root = screen.getByRole("group", { name: "The house" });
    assert.ok(root.classList.contains("mine") && root.id === "cal");
  });

  it("goes between events with the arrows, and opens one", () => {
    const opened: string[] = [];
    render(<House onOpen={(one) => opened.push(one.id)} />);
    focus(event("The Okafors"));
    key("ArrowRight"); // past the rest of the bar, to the next day with something
    assert.ok(focused() === event("Boiler"));
    key("ArrowLeft");
    assert.ok(focused() === event("The Okafors") || focused() === event("Breakfast"));
    focus(event("Boiler"));
    key("Enter");
    assert.deepEqual(opened, ["boiler"]);
    fireEvent.click(event("Breakfast"));
    assert.deepEqual(opened, ["boiler", "breakfast"]);
    assert.equal(tabStops(), 1);
  });

  it("lifts, moves by a step and a day, makes longer and puts down, saying each", () => {
    const seen: Moves = [];
    render(
      <StrictMode>
        <House seen={seen} />
      </StrictMode>,
    );
    focus(event("Boiler"));
    key(" ");
    assert.match(heard(), /^Lifted: Boiler visit, /);
    key("ArrowUp");
    assert.match(heard(), /24 December, .*10:15 to .*11:45$/);
    key("ArrowRight");
    key("ArrowDown", { shiftKey: true });
    assert.match(heard(), /25 December, .*10:15 to .*12:00$/);
    assert.deepEqual(seen, []);
    assert.ok(focused() === event("Boiler"));
    key(" ");
    assert.match(heard(), /^Put down: Boiler visit/);
    assert.deepEqual(seen, [["boiler", { start: "2026-12-25T10:15", end: "2026-12-25T12:00" }]]);
    assert.ok(focused() === event("Boiler"));
  });

  it("carries one into the next week, and puts it back on escape", () => {
    const seen: Moves = [];
    const dates: string[] = [];
    render(<House seen={seen} onDateChange={(date) => dates.push(date)} />);
    focus(event("Boiler"));
    key(" ");
    for (let i = 0; i < 4; i++) key("ArrowRight");
    assert.deepEqual(dates, ["2026-12-28"]);
    assert.match(event("Boiler").getAttribute("aria-label") ?? "", /28 December/);
    key("Escape");
    assert.match(heard(), /^Put back: Boiler visit, .*24 December/);
    assert.ok(focused() === event("Boiler"));
    assert.equal(dates.at(-1), "2026-12-24");
    assert.deepEqual(seen, []);
  });

  it("goes home and says so when the app doesn't take it", () => {
    render(<House refuse />);
    focus(event("Boiler"));
    key(" ");
    key("ArrowDown");
    key(" ");
    assert.match(heard(), /^It couldn't be moved: Boiler visit, .*10:30/);
    assert.match(event("Boiler").getAttribute("aria-label") ?? "", /10:30/);
  });

  it("stays while the app is asking, and goes home when it's rejected", async () => {
    let reject = (): void => undefined;
    render(<House answer={() => new Promise((_, no) => (reject = () => no(new Error("full"))))} />);
    focus(event("Boiler"));
    key(" ");
    key("ArrowDown");
    key(" ");
    assert.match(event("Boiler").getAttribute("aria-label") ?? "", /10:45/);
    await act(async () => {
      reject();
      await Promise.resolve();
    });
    assert.match(event("Boiler").getAttribute("aria-label") ?? "", /10:30/);
    assert.match(heard(), /^It couldn't be moved/);
  });

  it("doesn't lift a locked one", () => {
    render(<House />);
    focus(screen.getByRole("group", { name: /^Loft/ }));
    key(" ");
    assert.equal(heard(), "Loft closed can't be moved");
  });

  it("goes to empty times and makes an hour there", () => {
    const made: EventCalendarSpan[] = [];
    render(<House onCreate={(span) => made.push(span)} />);
    focus(event("Boiler"));
    key("ArrowUp");
    assert.match(focused().getAttribute("aria-label") ?? "", /24 December, .*10:00, free$/);
    key("Enter");
    key("ArrowLeft");
    key("Enter");
    key("PageDown");
    assert.match(focused().getAttribute("aria-label") ?? "", /30 December, .*10:00, free$/);
    assert.deepEqual(made, [
      { start: "2026-12-24T10:00", end: "2026-12-24T11:00" },
      { start: "2026-12-23T10:00", end: "2026-12-23T11:00" },
    ]);
  });

  it("goes about a month, and opens a day from how many more", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({
      id: `m${i}`,
      title: `Guest ${i}`,
      start: "2026-12-24T10:00",
      end: "2026-12-24T11:00",
    }));
    render(<House events={many} defaultView="month" />);
    focus(screen.getByRole("button", { name: /^Thursday,? 24 December$/ }));
    for (let i = 0; i < 3; i++) key("ArrowDown");
    assert.ok(focused() === event("Guest 2"));
    key("ArrowDown");
    assert.match(focused().textContent, /^3 more$/);
    key("ArrowDown");
    assert.match(focused().getAttribute("aria-label") ?? "", /31 December/);
    fireEvent.click(screen.getByRole("button", { name: /^3 more on/ }));
    assert.equal(screen.getByRole("tab", { name: "Day" }).getAttribute("aria-selected"), "true");
    assert.equal(screen.getAllByRole("button", { name: /^Guest/ }).length, 6);
  });

  it("shows a list where it's narrow, and the week where it isn't", () => {
    render(<House defaultView={undefined} />);
    const frame = document.querySelector<HTMLElement>(".anwyn-cal-frame");
    assert.ok(frame);
    act(() => resize(frame, 360, 600));
    assert.equal(screen.queryByRole("application"), null);
    assert.equal(screen.getAllByRole("heading", { level: 3 }).length, 2);
    act(() => resize(frame, 900, 600));
    assert.ok(screen.getByRole("application"));
    assert.equal(screen.queryByRole("heading", { level: 3 }), null);
  });

  it("draws what it can of rough events", () => {
    render(
      <House
        events={[
          { id: 'quo"te', title: "x".repeat(60), start: "2026-12-24T09:00", end: "2026-12-24T09:00" },
          { id: "bad", title: "Bad", start: "tomorrow", end: "2026-12-24T09:00" },
        ]}
      />,
    );
    focus(event("xxx"));
    key(" ");
    key("ArrowDown");
    assert.match(heard(), /9:15 to .*9:15$/);
    assert.equal(screen.queryByRole("button", { name: /^Bad/ }), null);
  });

  it("leaves nothing behind when it unmounts with an event in hand", () => {
    const { unmount } = render(
      <StrictMode>
        <House />
      </StrictMode>,
    );
    fireEvent.pointerDown(event("Boiler"), { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 30, clientY: 10 });
    assert.equal(document.querySelector(".anwyn-cal-layer")?.childElementCount, 1);
    unmount();
    assertClean();
  });
});
