// What stands in front of the camera: the real components, and nothing else that moves. film.mjs plays them.
import { useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Badge } from "anwyn/badge";
import { Button, HoldButton, LiquidButton, SlideButton } from "anwyn/button";
import { MultiCombobox } from "anwyn/combobox";
import { DataTable, type DataTableColumn } from "anwyn/data-table";
import { Develop } from "anwyn/develop";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/combobox.css";
import "anwyn/data-table.css";
import "anwyn/develop.css";
import { makeStays, type Stay } from "../../apps/docs/app/(docs)/data-table/stays";
import "./stage.css";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** One thing at a time, each fading into the next when film.mjs presses the hidden "Next scene". */
function Scenes({ children }: { children: ReactNode[] }) {
  const [at, setAt] = useState(0);
  return (
    <>
      <button type="button" id="next-scene" onClick={() => setAt(at + 1)}>
        Next scene
      </button>
      <div key={at} className="scene" data-late={at > 0 || undefined}>
        {children[at]}
      </div>
    </>
  );
}

function Buttons() {
  return (
    <Scenes>
      <Button onClick={() => after(900)}>Save changes</Button>
      <LiquidButton className="warm">Come on in</LiquidButton>
      <HoldButton onConfirm={() => after(700)}>Hold to delete</HoldButton>
      <SlideButton onConfirm={() => after(900)}>Slide to pay</SlideButton>
    </Scenes>
  );
}

const things = [
  { value: "boots", label: "Walking boots", group: "For the hill" },
  { value: "map", label: "A map", group: "For the hill" },
  { value: "binoculars", label: "Binoculars", group: "For the hill" },
  { value: "lunch", label: "A packed lunch", group: "From the kitchen" },
  { value: "flask", label: "A flask of tea", group: "From the kitchen" },
  { value: "dog-bed", label: "A dog bed", group: "For the room" },
];

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const columns: DataTableColumn<Stay>[] = [
  { id: "guest", header: "Guest", width: 210 },
  { id: "room", header: "Room", width: 150, filter: "choice" },
  {
    id: "status",
    header: "Status",
    width: 140,
    cell: ({ status }) => (
      <Badge tone={status === "Paid" ? "good" : status === "Due" ? "warn" : "neutral"}>{status}</Badge>
    ),
  },
  { id: "arrives", header: "Arrives", width: 130, cell: ({ arrives }) => day.format(new Date(arrives)) },
  { id: "nights", header: "Nights", width: 100, align: "end" },
  { id: "total", header: "Total", width: 110, align: "end", cell: ({ total }) => money.format(total) },
];

function Table() {
  const [stays, setStays] = useState(() => makeStays(240));
  return (
    <DataTable
      caption="Bookings"
      columns={columns}
      rows={stays}
      keyOf={(stay) => stay.id}
      search
      pageSize={7}
      selectable
      locale="en-GB"
      actions={(keys, clear) => (
        <Button
          variant="soft"
          onClick={() => {
            setStays(stays.map((stay) => (keys.includes(stay.id) ? { ...stay, status: "Paid" } : stay)));
            clear();
          }}
        >
          Mark as paid
        </Button>
      )}
    />
  );
}

const photos = [
  { src: "/samples/p1015.jpg", alt: "A long blue fjord", caption: "the fjord, early" },
  { src: "/samples/p1039.jpg", alt: "A waterfall in a green gorge", caption: "falls, after rain" },
  { src: "/samples/p1018.jpg", alt: "A road below green hills", caption: "road to the pass" },
  { src: "/samples/p10.jpg", alt: "Treetops before a calm sea", caption: "above the trees" },
  { src: "/samples/p29.jpg", alt: "Snow on steep mountains", caption: "last light, snow" },
];

const films: Record<string, { name: string; line: string; node: ReactNode }> = {
  button: { name: "Button", line: "It shows the wait and the result", node: <Buttons /> },
  combobox: {
    name: "Combobox",
    line: "What you pick goes to the field",
    node: <MultiCombobox label="What do you need?" placeholder="Boots, a flask, a map…" options={things} />,
  },
  "data-table": { name: "Data table", line: "Search, sort, choose", node: <Table /> },
  develop: {
    name: "Develop",
    line: "Pick one up and toss it",
    node: <Develop photos={photos} />,
  },
};

const slug = new URLSearchParams(location.search).get("film") ?? "button";
const film = films[slug];
if (!film) throw new Error(`No film is named "${slug}"`);
document.documentElement.dataset.film = slug;
createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <main>{film.node}</main>
    <p className="caption">
      <b>{film.name}</b> {film.line}
    </p>
    <div className="end" popover="manual">
      <p>Anwyn</p>
      <span>React components for real products</span>
      <code>npm i anwyn</code>
    </div>
  </>,
);
