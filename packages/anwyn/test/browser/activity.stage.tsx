import { Activity } from "../../dist/activity.js";

// A year by a fixed rule: nothing on every fifth day, else one to four.
const days = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  count: i % 5,
}));

export const Stage = (): React.ReactElement => (
  <Activity days={days} label="Walks" locale="en-GB" describe={(day) => `${day.count} walks ${day.date}`} />
);
