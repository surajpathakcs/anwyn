// Arrivals, departures and the week ahead, all read from the same stays.
import { dayName, leaves, roomName, stays, today, week, type Stay } from "./data";
import { Lines, Section } from "./parts";

const people = (stay: Stay) => `${stay.party} ${stay.party === 1 ? "guest" : "guests"}`;

export function Arrivals() {
  const due = stays.filter((s) => s.arrives >= today).sort((a, b) => a.arrives - b.arrives);
  return (
    <Section title="From today">
      <Lines
        lines={due.map((s) => ({
          lead: dayName(s.arrives),
          title: s.guest,
          detail: `${roomName(s.room)}, ${people(s)}, about ${s.eta}. ${s.note}`,
        }))}
      />
    </Section>
  );
}

export function Departures() {
  const due = stays.filter((s) => leaves(s) >= today).sort((a, b) => leaves(a) - leaves(b));
  return (
    <Section title="Checking out by 11">
      <Lines
        lines={due.map((s) => ({
          lead: dayName(leaves(s)),
          title: s.guest,
          detail: `${roomName(s.room)}, after ${s.nights} ${s.nights === 1 ? "night" : "nights"}`,
        }))}
      />
    </Section>
  );
}

export function Calendar() {
  const names = (list: Stay[]) => list.map((s) => `${s.guest} (${roomName(s.room)})`).join(", ");
  return (
    <Section title="The next seven days">
      <Lines
        lines={week.map((day) => {
          const arriving = stays.filter((s) => s.arrives === day);
          const leaving = stays.filter((s) => leaves(s) === day);
          return {
            lead: dayName(day),
            title: arriving.length ? `In: ${names(arriving)}` : "No arrivals",
            detail: leaving.length ? `Out: ${names(leaving)}` : "No departures",
          };
        })}
      />
    </Section>
  );
}
