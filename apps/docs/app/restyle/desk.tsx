"use client";

import { useState } from "react";
import { Badge, type BadgeProps } from "anwyn/badge";
import { Button } from "anwyn/button";
import { RadioCards, Switch } from "anwyn/choice";
import { Combobox } from "anwyn/combobox";
import { DataTable, type DataTableColumn } from "anwyn/data-table";
import { DatePicker } from "anwyn/date-picker";
import { Dialog } from "anwyn/dialog";
import { NumberField } from "anwyn/fields";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import { toast, Toaster } from "anwyn/toast";
import "anwyn/styles.css";

const brands = [
  { id: "harbour", name: "Freight office" },
  { id: "night", name: "Night shift" },
  { id: "pip", name: "Toy library" },
  { id: "plain", name: "As it comes" },
];

type State = "Waiting" | "On its way" | "Delivered" | "Late";
interface Parcel {
  id: string;
  to: string;
  town: string;
  state: State;
  weight: number;
  driver: string;
}

const tones: Record<State, BadgeProps["tone"]> = {
  Waiting: "neutral",
  "On its way": "info",
  Delivered: "good",
  Late: "bad",
};
const states: State[] = ["Waiting", "On its way", "Delivered", "Late"];
const towns = ["Portree", "Oban", "Ullapool", "Mallaig", "Kyle", "Inverness"];
const people = ["M. Okafor", "Isla Munro", "Tomasz Lis", "Priya Nair", "J. Haldane", "Ana Reyes", "Callum Bain"];
const drivers = ["Rowan Ade", "Fergus Kerr", "Mina Sato", "Dele Musa", "Orla Quinn", "Petra Vance"];
const parcels: Parcel[] = Array.from({ length: 48 }, (_, i) => ({
  id: `P-${2041 + i * 3}`,
  to: people[(i * 5) % people.length],
  town: towns[(i * 7) % towns.length],
  state: states[(i * 3 + (i >> 2)) % states.length],
  weight: ((i * 37) % 290) / 10 + 0.4,
  driver: i % 3 ? drivers[i % drivers.length] : "",
}));

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function Desk() {
  const [brand, setBrand] = useState("harbour");
  const [rows, setRows] = useState(parcels);
  const [open, setOpen] = useState<Parcel | null>(null);
  const [shown, setShown] = useState<Parcel>(parcels[0]);

  const ask = (parcel: Parcel) => {
    setShown(parcel);
    setOpen(parcel);
  };
  const assign = async (data: FormData) => {
    await wait(700);
    const driver = drivers.find((name) => name === data.get("driver"));
    if (driver === "Petra Vance") return { driver: "Petra is off this week." };
    setRows((all) => all.map((row) => (row.id === shown.id ? { ...row, driver: driver ?? "" } : row)));
    setOpen(null);
    toast(`${shown.id} goes with ${driver}.`);
  };
  const save = async (data: FormData) => {
    await wait(700);
    if (!String(data.get("email")).endsWith(".example")) return { email: "We can't send to this address." };
    toast("Settings saved.");
  };

  const columns: DataTableColumn<Parcel>[] = [
    { id: "id", header: "Parcel", width: 110 },
    { id: "to", header: "For", width: 150 },
    { id: "town", header: "Town", filter: "choice", width: 130 },
    {
      id: "state",
      header: "State",
      filter: "choice",
      width: 140,
      cell: (row) => (
        <Badge tone={tones[row.state]} dot>
          {row.state}
        </Badge>
      ),
    },
    { id: "weight", header: "Kilos", filter: "number", align: "end", width: 100, cell: (row) => row.weight.toFixed(1) },
    {
      id: "driver",
      header: "Driver",
      width: 160,
      cell: (row) => (
        <Button className="text-[0.85em]" variant={row.driver ? "plain" : "soft"} onClick={() => ask(row)}>
          {row.driver || "Choose"}
        </Button>
      ),
    },
  ];

  return (
    <div className="restyle" data-brand={brand} data-theme={brand === "night" ? "dark" : "light"}>
      <div className="mx-auto grid max-w-6xl gap-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[2em] leading-tight font-semibold">Parcels</h1>
          <Select
            label="Brand"
            showLabel
            className="w-56"
            options={brands.map(({ id, name }) => ({ value: id, label: name }))}
            value={brand}
            onValueChange={setBrand}
          />
        </header>

        <DataTable
          caption="Parcels"
          rows={rows}
          columns={columns}
          keyOf={(row) => row.id}
          search
          selectable
          pageSize={8}
        />

        <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <h2>Settings</h2>
          <Form onSubmit={save} className="max-w-xl">
            <Input label="Office name" name="office" defaultValue="Portree depot" required />
            <Input label="Send late notices to" name="email" type="email" defaultValue="desk@depot.example" required />
            <RadioCards
              label="Deliver by"
              name="speed"
              columns={2}
              defaultValue="noon"
              options={[
                { value: "noon", label: "Noon", hint: "Two vans" },
                { value: "evening", label: "Evening", hint: "One van" },
              ]}
            />
            <NumberField label="Heaviest parcel, in kilos" name="kilos" defaultValue={30} min={1} max={60} />
            <Switch label="Text people when it's close" hint="About ten minutes before" name="text" defaultChecked />
            <FormButton>Save settings</FormButton>
          </Form>
        </section>
      </div>

      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={`Who takes ${shown.id}?`}
        text={`To ${shown.to}, ${shown.town}`}
      >
        <Form key={shown.id} onSubmit={assign}>
          <Combobox
            label="Driver"
            name="driver"
            required
            defaultValue={shown.driver || undefined}
            options={drivers.map((name) => ({ value: name, label: name }))}
          />
          <DatePicker label="Day" name="day" defaultValue="2026-12-28" />
          <FormButton>Give it to them</FormButton>
        </Form>
      </Dialog>
      <Toaster />
    </div>
  );
}
