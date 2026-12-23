"use client";

import { useEffect, useRef, useState } from "react";
import { Combobox, MultiCombobox, type ComboboxOption } from "anwyn/combobox";
import "anwyn/combobox.css";

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d={d} strokeLinejoin="round" />
  </svg>
);

const things: ComboboxOption[] = [
  { value: "boots", label: "Walking boots", group: "For the hill", icon: icon("M4 2h4v7l5 2v3H4z") },
  {
    value: "map",
    label: "A map",
    group: "For the hill",
    icon: icon("m2 4 4-2 4 2 4-2v10l-4 2-4-2-4 2zm4-2v10m4-8v10"),
  },
  { value: "binoculars", label: "Binoculars", group: "For the hill", keywords: "birds eagles otters" },
  { value: "lunch", label: "A packed lunch", group: "From the kitchen", keywords: "sandwiches picnic" },
  { value: "breakfast", label: "Early breakfast", group: "From the kitchen", detail: "from 6" },
  { value: "flask", label: "A flask of tea", group: "From the kitchen" },
  {
    value: "cot",
    label: "A cot",
    group: "For the room",
    icon: icon("M2 4v10m12-10v10M2 11h12M5 6v5m3-5v5m3-5v5M2 6h12"),
  },
  { value: "dog-bed", label: "A dog bed", group: "For the room" },
  { value: "bottle", label: "A hot water bottle", group: "For the room" },
];

const guests = [
  "Ailsa Munro",
  "Alasdair Beaton",
  "Amara Okafor",
  "Anika Larsen",
  "Bashir Rahman",
  "Beatriz Lopes",
  "Calum Nicolson",
  "Chiara Ferrante",
  "Daniel Kowalski",
  "Eilidh MacAskill",
  "Elif Yıldız",
  "Euan Gillies",
  "Fiona Matheson",
  "François Dubois",
  "Grace Whitfield",
  "Hamish Ross",
  "Hana Sato",
  "Ingrid Solberg",
  "Iona MacLeod",
  "Jamal Carter",
  "Jonas Weber",
  "Kirsty Lamont",
  "Lachlan Stewart",
  "Lucía Navarro",
  "Mairi Campbell",
  "Marek Novák",
  "Meera Iyer",
  "Niamh Doyle",
  "Oisín Byrne",
  "Oluwaseun Adeyemi",
  "Priya Nair",
  "Rory Macdonald",
  "Saoirse Kelly",
  "Seòras Grant",
  "Sofia Lindqvist",
  "Tomás Herrera",
  "Una Fraser",
  "Wei Zhang",
  "Yusuf Demir",
  "Zoë Sinclair",
];
const rooms = ["Loft", "Stable", "Garden room", "Seaward"];
const people = guests.map((name, at) => ({ value: name, label: name, detail: rooms[at % rooms.length] }));

const places = [
  "Fairy Pools",
  "Kilt Rock",
  "Neist Point",
  "Old Man of Storr",
  "Quiraing",
  "Talisker Bay",
  "Coral Beach",
  "Dunvegan Castle",
];

/** Stands in for a search on your server. */
function PlaceSearch() {
  const [all, setAll] = useState(places);
  const [shown, setShown] = useState(places);
  const [loading, setLoading] = useState(false);
  const [value, setValue] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (text: string) => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(() => {
      setShown(all.filter((place) => place.toLowerCase().includes(text.trim().toLowerCase())));
      setLoading(false);
    }, 600);
  };

  return (
    <Combobox
      label="Where are you walking?"
      placeholder="Search, or add your own"
      options={shown.map((place) => ({ value: place, label: place }))}
      value={value}
      onValueChange={setValue}
      onSearch={search}
      loading={loading}
      onCreate={(text) => {
        setAll((now) => [...now, text]);
        setShown((now) => [...now, text]);
        setValue(text);
      }}
    />
  );
}

export function ComboboxDemo() {
  return (
    <div className="mt-12 grid gap-8 rounded-3xl border border-rule p-5 sm:p-9">
      <MultiCombobox
        label="What do you need?"
        placeholder="Boots, a cot, breakfast…"
        options={things}
        defaultValue={["boots"]}
      />
      <Combobox label="Guest" placeholder="Start typing a name" options={people} />
      <PlaceSearch />
    </div>
  );
}
