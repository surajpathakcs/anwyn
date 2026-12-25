import { StrictMode, useState, type ReactNode } from "react";
import { Dialog } from "../../dist/dialog.js";
import { Filters, matches, type Filter, type FilterField, type FilterOption } from "../../dist/filters.js";

declare global {
  interface Window {
    /** What's been asked for, by its query, to be answered by the test. */
    __asked: Record<string, (options: FilterOption[] | null) => void>;
  }
}

interface StageProps {
  value?: Filter[];
  /** What the app does with a change. "slow" takes it 300 ms later, "renames" gives every filter another id. */
  app?: "takes" | "refuses" | "slow" | "renames";
  dir?: "ltr" | "rtl";
  isInDialog?: boolean;
  search?: boolean;
  /** Two thousand rooms. */
  isLong?: boolean;
}

const rooms = ["Loft", "Garden", "Harbour", "Bothy"].map((label) => ({ value: label.toLowerCase(), label }));
const many = Array.from({ length: 2000 }, (_, i) => ({ value: `r${i}`, label: `Room number ${i}` }));
const fields: FilterField[] = [
  { id: "room", label: "Room", kind: "choice", options: rooms },
  { id: "guest", label: "Guest", kind: "text" },
  { id: "price", label: "Price", kind: "number", unit: "£" },
  { id: "arrives", label: "Arrives", kind: "date" },
  { id: "paid", label: "Paid", kind: "yes" },
  {
    id: "town",
    label: "Town",
    kind: "choice",
    options: (query) =>
      new Promise((resolve, reject) => {
        window.__asked = {
          ...window.__asked,
          [query]: (options) => {
            if (options) resolve(options);
            else reject(new Error("no"));
          },
        };
      }),
  },
];
const rows = [
  { guest: "Morag", room: "loft", price: 90, arrives: "2027-01-08", paid: true },
  { guest: "Jonas", room: "harbour", price: 140, arrives: "2027-01-20", paid: false },
];

const long = fields.map((field) => (field.id === "room" ? { ...field, options: many } : field)) as FilterField[];

/** Filters over two bookings, in an app of the kind asked for. */
export function Stage({
  value = [],
  app = "takes",
  dir,
  isInDialog = false,
  search,
  isLong = false,
}: StageProps): ReactNode {
  const [filters, setFilters] = useState(value);
  const [open, setOpen] = useState(false);
  const change = (next: Filter[]): void => {
    if (app === "takes") setFilters(next);
    if (app === "slow") setTimeout(() => setFilters(next), 300);
    if (app === "renames") setFilters(next.map((one, i) => ({ ...one, id: `server-${i}` })));
  };
  const all = (
    <Filters search={search} fields={isLong ? long : fields} value={filters} onValueChange={change} locale="en-GB" />
  );
  return (
    <StrictMode>
      <div dir={dir} style={{ padding: 16 }}>
        <button type="button" onClick={() => setOpen(true)}>
          Before
        </button>
        {isInDialog ? (
          <Dialog open={open} onClose={() => setOpen(false)} title="Bookings">
            {all}
          </Dialog>
        ) : (
          all
        )}
        <button type="button" data-drop="" onClick={() => setFilters((now) => now.slice(1))}>
          After
        </button>
        <output data-value="">{JSON.stringify(filters.map(({ field, is, value: has }) => [field, is, has]))}</output>
        <output data-found="">
          {rows
            .filter((row) => matches(row, filters))
            .map(({ guest }) => guest)
            .join()}
        </output>
      </div>
    </StrictMode>
  );
}
