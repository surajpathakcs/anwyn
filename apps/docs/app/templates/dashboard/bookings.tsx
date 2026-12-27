import { Button } from "anwyn/button";
import { Select } from "anwyn/select";
import { Table, type TableColumn } from "anwyn/table";
import { Tabs } from "anwyn/tabs";
import "anwyn/select.css";
import "anwyn/table.css";
import "anwyn/tabs.css";
import { date, money, roomOf, rooms, stayOf, totalOf, type Booking } from "./content";
import { Heading } from "./heading";

export const views = [
  { id: "all", label: "All" },
  { id: "house", label: "In house" },
  { id: "arriving", label: "Arriving" },
  { id: "coming", label: "Coming" },
];

interface BookingsProps {
  bookings: Booking[];
  checkedIn: readonly string[];
  view: string;
  onViewChange: (view: string) => void;
  room: string;
  onRoomChange: (room: string) => void;
  selected: string[];
  onSelectedChange: (keys: string[]) => void;
  onMarkPaid: (rows: Booking[]) => void;
  onSendDirections: (rows: Booking[]) => void;
}

export function Bookings({ bookings, checkedIn, view, room, ...on }: BookingsProps) {
  const rows = bookings.filter((booking) => {
    const stay = stayOf(booking, checkedIn);
    const inView =
      view === "all" ||
      (view === "house" && (stay === "Staying" || stay === "Here" || stay === "Leaving today")) ||
      (view === "arriving" && stay === "Arriving") ||
      (view === "coming" && stay === "Coming");
    return inView && (room === "any" || booking.room === room);
  });

  const columns: TableColumn<Booking>[] = [
    { id: "guest", header: "Guest", value: (b) => b.guest, cell: (b) => b.guest, sortable: true },
    { id: "room", header: "Room", value: (b) => roomOf(b).name, cell: (b) => roomOf(b).name, sortable: true },
    { id: "arrives", header: "Arrives", value: (b) => b.arrives, cell: (b) => date(b.arrives), sortable: true },
    { id: "leaves", header: "Leaves", value: (b) => b.arrives + b.nights, cell: (b) => date(b.arrives + b.nights) },
    { id: "stay", header: "Stay", value: (b) => stayOf(b, checkedIn), cell: (b) => stayOf(b, checkedIn) },
    { id: "total", header: "Total", align: "end", value: totalOf, cell: (b) => money(totalOf(b)), sortable: true },
    {
      id: "paid",
      header: "Payment",
      value: (b) => (b.paid ? "Paid" : "Due"),
      cell: (b) => <span className={b.paid ? "text-(--quiet)" : "font-medium"}>{b.paid ? "Paid" : "Due"}</span>,
    },
  ];

  return (
    <section id="bookings" aria-labelledby="bookings-title" className="scroll-mt-6">
      <Heading id="bookings-title">Bookings</Heading>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Which bookings" tabs={views} value={view} onValueChange={on.onViewChange} />
        <Select
          label="Room"
          options={[
            { value: "any", label: "Any room" },
            ...rooms.map((r) => ({ value: r.id, label: r.name, detail: money(r.rate) })),
          ]}
          value={room}
          onValueChange={on.onRoomChange}
        />
      </div>
      <Table
        caption="Bookings around 17 June"
        className="tabular-nums"
        columns={columns}
        rows={rows}
        keyOf={(b) => b.id}
        selectable
        selected={on.selected}
        onSelectedChange={on.onSelectedChange}
        empty="No bookings here."
        actions={(chosen, clear) => (
          <>
            <Button
              variant="soft"
              onClick={() => {
                on.onMarkPaid(chosen);
                clear();
              }}
            >
              Mark paid
            </Button>
            <Button
              variant="plain"
              onClick={() => {
                on.onSendDirections(chosen);
                clear();
              }}
            >
              Send directions
            </Button>
          </>
        )}
      />
    </section>
  );
}
