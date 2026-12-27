import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { EventCalendarDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "event-calendar") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

const tone = (name: string, light: string, dark: string) => ({
  name: `--anwyn-cal-${name}`,
  light,
  dark,
  children: "An event's ground. Add -ink for its words and -line for its edge.",
});

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Event calendar">
        An event is a thing you can pick up. Carry one to another day, pull its edge to make it longer, or draw on an
        empty time to make one.
      </DocHeader>

      <Views slug="event-calendar">
        <EventCalendarDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The time an event would have is written on it as it goes, and an outline shows where it would land. Let go
        outside, or press Escape, and it glides home. Near an edge the hours scroll by themselves. With a finger, hold
        for a moment first, so that scrolling stays scrolling.
      </p>
      <p className={p}>
        There is a day, a week, a month and a list. Events that overlap share the width of their day. A day with more
        than fits says how many more, and opens. Press a day&apos;s name to see it alone. Without a day or a list among
        the views, the rest of the day is shown where it is. Where the calendar is narrower than 30rem it starts as the
        list, unless you choose a view.
      </p>
      <p className={p}>
        An event that lasts a day or more lies in the row at the top, even when it has times. A night that ends in the
        morning is cut in two by midnight, and either half can be taken.
      </p>

      <Blueprint slug="event-calendar">
        Only the copy in hand moves. It lands on the nearest quarter of an hour, or exactly where it was.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="event-calendar" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { EventCalendar } from "anwyn/event-calendar";
import "anwyn/event-calendar.css";

const [events, setEvents] = useState([
  { id: "1", title: "Boiler visit", start: "2026-12-23T10:30", end: "2026-12-23T12:00", tone: "rust" },
  { id: "2", title: "The Okafors", start: "2026-12-20", end: "2026-12-23", tone: "slate" },
]);

<EventCalendar
  label="The guest house"
  events={events}
  onMove={(event, change) =>
    setEvents((now) => now.map((one) => (one.id === event.id ? { ...one, ...change } : one)))
  }
/>`}</Code>
      <p className={p}>
        Leave out <C>onMove</C> and nothing can be moved. Add <C>onCreate</C> and empty time can be pressed or drawn on;
        it gets a <C>start</C> and an <C>end</C>, and the event is yours to make. <C>onOpen</C> gets the event that was
        pressed.
      </p>

      <h2 className={h2}>Times are what the clock on the wall says</h2>
      <p className={p}>
        A guest house&apos;s nine o&apos;clock is nine o&apos;clock, wherever the person looking at it is. So times are
        plain text, <C>2026-12-24T09:30</C>, or a day alone for all day, and never a <C>Date</C>. An <C>end</C> is not
        included: all day on the 24th ends on the 25th. A time with a zone, such as one ending in Z, is left out with a
        warning. Turn yours into the time there first:
      </p>
      <Code>{`const wall = (utc, timeZone) =>
  new Date(utc).toLocaleString("sv-SE", { timeZone }).slice(0, 16).replace(" ", "T");

wall("2026-07-24T08:30:00Z", "Europe/London"); // "2026-07-24T09:30"`}</Code>

      <h2 className={h2}>Saving it</h2>
      <p className={p}>
        Return a promise from <C>onMove</C> and the event stays where it was put while you save. If it&apos;s rejected,
        it glides back and says so.
      </p>
      <Code>{`async function move(event, change) {
  const answer = await fetch("/api/events/" + event.id, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(change),
  });
  if (!answer.ok) throw new Error("not saved");
  setEvents((now) => now.map((one) => (one.id === event.id ? { ...one, ...change } : one)));
}

<EventCalendar label="The guest house" events={events} onMove={move} />`}</Code>

      <h2 className={h2}>Opening hours and working days</h2>
      <Code>{`<EventCalendar label="The desk" events={events} hours={[7, 20]} days={[1, 2, 3, 4, 5]} step={30} />`}</Code>
      <p className={p}>
        An event that begins outside <C>hours</C> is never hidden: the day is widened to hold it. One on a day you leave
        out isn&apos;t shown.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "events",
            type: "{ id, title, start, end, tone?, note?, locked? }[]",
            children: "What's in it, in any order. A locked one can be opened but not moved.",
          },
          { name: "label", type: "string", children: "Its name for screen readers." },
          {
            name: "view, defaultView",
            type: '"day" | "week" | "month" | "list"',
            default: '"week"',
            children: 'The view. "list" where it\'s narrower than 30rem, unless you give one.',
          },
          { name: "onViewChange", type: "(view) => void", optional: true, children: "Called when it changes." },
          { name: "views", type: "view[]", default: "all four", children: "The ones to choose from." },
          {
            name: "date, defaultDate",
            type: "string",
            default: "today",
            children: "Any day in what's shown. Give one to have the events in the server's HTML.",
          },
          { name: "onDateChange", type: "(date: string) => void", optional: true, children: "Called when it changes." },
          {
            name: "onMove",
            type: "(event, { start, end }) => unknown",
            optional: true,
            children: "Makes events movable. May return a promise.",
          },
          {
            name: "onCreate",
            type: "({ start, end }) => void",
            optional: true,
            children: "Makes empty time something to press or draw on.",
          },
          { name: "onOpen", type: "(event) => void", optional: true, children: "Called on a press or Enter." },
          { name: "hours", type: "[number, number]", default: "[0, 24]", children: "What a day holds." },
          { name: "scrollTo", type: "number", default: "8", children: "The hour at the top when it opens." },
          { name: "step", type: "number", default: "15", children: "Times go by this many minutes, 5 to 60." },
          { name: "weekStart", type: "number", default: "the locale's", children: "0 for Sunday, to 6." },
          { name: "days", type: "number[]", default: "all", children: "The weekdays shown, 0 for Sunday." },
          { name: "locale", type: "string", default: "the page's", children: "How days and times are written." },
          { name: "labels", type: "Partial<EventCalendarLabels>", optional: true, children: "What it says." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-cal-hour", light: "4em", dark: "4em", children: "How tall an hour is." },
          {
            name: "--anwyn-cal-height",
            light: "min(42em, 78svh)",
            dark: "min(42em, 78svh)",
            children: "Of the hours and the list, before they scroll. A month is as tall as its weeks.",
          },
          {
            name: "--anwyn-cal-day",
            light: "5.5em",
            dark: "5.5em",
            children: "The slimmest a day gets in a week, before it scrolls sideways.",
          },
          { name: "--anwyn-cal-paper", light: "#ffffff", dark: "#1e1e1e", children: "The ground." },
          { name: "--anwyn-cal-ink", light: "#171717", dark: "#ededed", children: "Words, and today." },
          { name: "--anwyn-cal-quiet", light: "#666666", dark: "#a1a1a1", children: "Hours and weekdays." },
          { name: "--anwyn-cal-bed", light: "#171717 at 6.5%", dark: "#ededed at 9%", children: "Behind the views." },
          { name: "--anwyn-cal-line", light: "#171717 at 10%", dark: "#ededed at 11%", children: "Lines." },
          {
            name: "--anwyn-cal-shade",
            light: "#282014 at 28%",
            dark: "#000000 at 70%",
            children: "Under what's held.",
          },
          { name: "--anwyn-cal-now", light: "#a8452f", dark: "#e08a72", children: "The line for now." },
          tone("neutral", "#ededed", "#383838"),
          tone("moss", "#dfe8dd", "#2a3a2f"),
          tone("rust", "#f4e2db", "#46291f"),
          tone("slate", "#dfe7ec", "#26363f"),
          tone("straw", "#f3ead0", "#3e3519"),
          tone("heather", "#eae2ed", "#3a2e41"),
        ]}
      />
      <p className={p}>Everything is sized in em: change the font size and all of it follows.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The days are one tab stop. Up and down go through a day, left and right to the same time on the next, Page Up
        and Page Down turn the page. With <C>onCreate</C> the arrows stop at empty times too, and Enter makes an event
        there. On an event, Enter opens it.
      </p>
      <p className={p}>
        Space lifts an event. Then up and down move it by a step, left and right by a day, and Shift with up or down
        changes its length; for one that lasts all day, Shift with left or right. Space puts it down and Escape puts it
        back. Each step is said, such as &quot;Thursday 24 December, 9:45 to 10:45&quot;, and an event&apos;s name holds
        its title, day, times and note.
      </p>
      <p className={p}>
        The days are an <C>application</C>, so that a screen reader lets those keys through. The list is a plain list
        with a heading for each day, and the better one for reading. Moving by touch with a screen reader on isn&apos;t
        possible: offer the times as fields in whatever <C>onOpen</C> opens.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        An event in hand still follows the pointer. Pages change and events land at once, without gliding.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        It draws and moves events. Repeating ones, guests and reminders are yours: write out each repeat as an event
        with an id of its own. An event can&apos;t be dragged between the hours and the all-day row.
      </p>
    </DocPage>
  );
}
