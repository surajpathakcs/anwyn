import { Chart } from "anwyn/chart";
import "anwyn/chart.css";
import { leaves, roomName, rooms, stays, taken, today, week } from "./data";
import { Lines, Section } from "./parts";

const nights = week.map((day) => ({ day: `${day} Jun`, taken: taken(day) }));

export function Today() {
  const arriving = stays.filter((s) => s.arrives === today);
  const leaving = stays.filter((s) => leaves(s) === today);
  return (
    <>
      <p className="mt-2 text-muted">
        {arriving.length} to arrive, {leaving.length} to see off, {taken(today)} of {rooms.length} rooms taken tonight.
      </p>
      <Section title="Arriving">
        <Lines
          lines={arriving.map((s) => ({ lead: s.eta, title: s.guest, detail: `${roomName(s.room)}. ${s.note}` }))}
        />
      </Section>
      <Section title="Rooms taken this week">
        <Chart
          kind="bar"
          label="Rooms taken each night from 17 to 23 June"
          data={nights}
          x="day"
          series={[{ id: "taken", name: "Rooms taken", colour: "light-dark(#3f6b4f, #8fbf9c)" }]}
          locale="en-GB"
          height={180}
        />
      </Section>
    </>
  );
}
