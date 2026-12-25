import type { GridChange, GridColumn, GridValue } from "anwyn/data-grid";

const MONTHS = ["April", "May", "June", "July", "August", "September", "October"] as const;
type Month = (typeof MONTHS)[number];

export interface Room extends Record<Month, number | null> {
  id: string;
  view: string;
  open: boolean;
  from: string;
}

const room = (id: string, view: string, open: boolean, from: string, rates: number[]): Room => ({
  ...{ id, view, open, from },
  ...(Object.fromEntries(MONTHS.map((month, i) => [month, rates[i]])) as Record<Month, number>),
});

export const ROOMS: Room[] = [
  room("The loft", "sea", true, "2027-04-01", [110, 125, 140, 165, 165, 135, 115]),
  room("Garden room", "garden", true, "2027-04-01", [95, 105, 120, 140, 140, 115, 95]),
  room("The study", "hill", true, "2027-04-09", [85, 95, 105, 120, 120, 100, 85]),
  room("Sea room", "sea", true, "2027-04-01", [120, 135, 150, 180, 180, 145, 125]),
  room("Twin", "garden", true, "2027-04-09", [90, 100, 110, 130, 130, 105, 90]),
  room("Box room", "none", false, "2027-05-01", [55, 60, 70, 80, 80, 65, 55]),
  room("The bothy", "hill", true, "2027-05-01", [75, 85, 95, 110, 110, 90, 75]),
  room("Boat house", "sea", false, "2027-06-01", [130, 145, 165, 195, 195, 155, 130]),
];

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  trailingZeroDisplay: "stripIfInteger",
});
const money = (value: GridValue): string => (typeof value === "number" ? pounds.format(value) : "");

export const COLUMNS: GridColumn<Room>[] = [
  { id: "id", header: "Room", width: 128, editable: false },
  ...MONTHS.map((month): GridColumn<Room> => ({
    ...{ id: month, header: month, kind: "number", width: 100, format: money },
    check: (value) => (typeof value === "number" && value < 0 ? "A rate can't be below nothing" : undefined),
  })),
  {
    ...{ id: "mean", header: "Average", kind: "number", width: 92, editable: false, format: money },
    value: (row) => {
      const set = MONTHS.map((month) => row[month]).filter((rate) => rate !== null);
      return set.length > 0 ? Math.round(set.reduce((sum, rate) => sum + rate, 0) / set.length) : null;
    },
  },
  {
    ...{ id: "view", header: "View", kind: "choice", width: 116 },
    options: [
      { value: "sea", label: "The sea" },
      { value: "hill", label: "The hill" },
      { value: "garden", label: "Garden" },
      { value: "none", label: "None" },
    ],
  },
  { id: "from", header: "Open from", kind: "date", width: 120 },
  { id: "open", header: "To let", kind: "check", width: 76 },
];

export const withChanges = (rooms: Room[], changes: readonly GridChange[]): Room[] =>
  rooms.map((one) =>
    changes.reduce((now, { key, column, to }) => (key === one.id ? { ...now, [column]: to } : now), one),
  );

/** A server a second away, that won't have the bothy touched. */
export async function save(changes: readonly GridChange[]): Promise<void> {
  await new Promise((done) => setTimeout(done, 900));
  if (changes.some((change) => change.key === "The bothy")) throw new Error("The bothy is let by its owner");
}
