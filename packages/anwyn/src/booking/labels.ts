// Booking's own words, in English.
import type { BookingLabels } from "./types";

export const LABELS: BookingLabels = {
  previous: "Previous month",
  next: "Next month",
  back: "Back to the month",
  nothing: "Nothing free this month",
  nextFree: "Next free month",
  loading: "Looking for free times",
  duration: (minutes) => `${minutes} min`,
  free: (count) => (count === 1 ? "1 time free" : `${count} times free`),
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  noTimes: "No times",
  to: "to",
  change: "Change",
  confirm: "Confirm",
  booking: "Booking…",
  booked: "Booked",
  gone: "That time has just gone. Please choose another.",
  zone: (name) => `Times in ${name}`,
  zoneLabel: "Time zone",
};
