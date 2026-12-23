"use client";

import Image from "next/image";
import { useState } from "react";
import { Navbar, type NavbarItem } from "anwyn/navbar";
import "anwyn/navbar.css";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

const rooms = [
  { name: "The Loft", price: "£145", photo: "p1018.jpg" },
  { name: "Shore Room", price: "£120", photo: "p1050.jpg" },
  { name: "Garden Room", price: "£95", photo: "p28.jpg" },
];
const places = [
  { name: "The Quiraing", text: "Twenty minutes north. Go early." },
  { name: "Fairy Pools", text: "Cold, clear and worth the walk." },
  { name: "Neist Point", text: "The lighthouse, for the sunset." },
  { name: "Portree", text: "Shops, the harbour, the last bus." },
];

const items: NavbarItem[] = [
  {
    id: "rooms",
    label: "Rooms",
    panel: (
      <div className="grid w-[30em] max-w-full grid-cols-3 gap-2">
        {rooms.map((room) => (
          <a key={room.name} href="#rooms" className="rounded-xl no-underline">
            <span className="relative block aspect-[4/3] overflow-hidden rounded-xl">
              <Image src={`/samples/${room.photo}`} alt="" fill sizes="240px" className="object-cover" />
            </span>
            <span className="block px-1 pt-2 font-medium">{room.name}</span>
            <span className="block px-1 pb-1 tabular-nums opacity-70">{room.price} a night</span>
          </a>
        ))}
      </div>
    ),
  },
  {
    id: "island",
    label: "Island",
    panel: (
      <ul className="m-0 w-[19em] max-w-full list-none p-0">
        {places.map((place) => (
          <li key={place.name}>
            <a href="#island" className="block rounded-xl px-3 py-2 no-underline hover:bg-foreground/5">
              <span className="block font-medium">{place.name}</span>
              <span className="block opacity-70">{place.text}</span>
            </a>
          </li>
        ))}
      </ul>
    ),
  },
  { id: "journal", label: "Journal", href: "#journal" },
];

export function NavbarDemo() {
  const [width, setWidth] = useState("wide");
  return (
    <div className="mt-12">
      <Tabs
        className="hidden sm:block [&_[role=tablist]]:mx-auto"
        label="Screen"
        value={width}
        onValueChange={setWidth}
        tabs={[
          { id: "wide", label: "Wide" },
          { id: "phone", label: "Phone" },
        ]}
      />
      <div
        className="mx-auto mt-4 h-[32rem] overflow-y-auto overscroll-contain rounded-3xl border border-rule bg-background"
        style={{ maxWidth: width === "phone" ? "23rem" : "100%" }}
      >
        <Navbar
          brand={
            <a href="#home" className="text-lg no-underline">
              Ashgrove
            </a>
          }
          label="Ashgrove"
          labels={{ open: "Open menu", close: "Close menu" }}
          items={items}
          end={
            <a
              href="#book"
              className="inline-flex min-h-10 items-center rounded-full bg-foreground px-5 font-medium text-background no-underline"
            >
              Book
            </a>
          }
        />
        <div className="px-5 pb-10">
          <figure className="relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl p-6 text-white sm:aspect-[16/10]">
            <Image
              src="/samples/p1043.jpg"
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 832px) 784px, 100vw"
              className="-z-20 object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/65 to-transparent to-60%" />
            <figcaption>
              <p className="text-3xl font-medium tracking-[-0.03em] text-balance">A guest house on Skye</p>
              <p className="mt-1 text-white/90">Three rooms, one long table.</p>
            </figcaption>
          </figure>
          <p className="mt-6 max-w-lg leading-7">
            The house sits above the shore road, a short walk from the pier. Breakfast is at eight, or whenever the
            boats let you.
          </p>
          <p className="mt-4 max-w-lg leading-7">
            Come in spring for the light and in October for the quiet. The stove is lit from the first cold evening.
          </p>
          <p className="mt-4 max-w-lg leading-7">
            We can lend boots, a map with our own notes on it, and a flask that has been up most of the hills.
          </p>
        </div>
      </div>
    </div>
  );
}
