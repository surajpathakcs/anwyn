"use client";

import Image from "next/image";
import { useState } from "react";
import { Select } from "anwyn/select";
import "anwyn/select.css";

const rooms = [
  { value: "loft", label: "The Loft", price: 96, photo: "p1018.jpg", text: "Up a ladder, under the slates." },
  { value: "stable", label: "The Stable", price: 110, photo: "p10.jpg", text: "Thick walls and its own front door." },
  {
    value: "garden",
    label: "The Garden Room",
    price: 124,
    photo: "p28.jpg",
    text: "On the ground floor, by the pines.",
  },
  { value: "burn", label: "The Burn Room", price: 118, photo: "p15.jpg", text: "You hear the water all night." },
  {
    value: "west",
    label: "The West Room",
    price: 140,
    photo: "p1015.jpg",
    text: "The largest, and the last to go dark.",
  },
] as const;

const roomOptions = rooms.map(({ value, label, price }) => ({
  value,
  label,
  detail: value === "stable" ? "Taken" : `£${price}`,
  disabled: value === "stable",
}));

export function RoomDemo() {
  const [value, setValue] = useState("garden");
  const room = rooms.find((one) => one.value === value) ?? rooms[0];
  return (
    <div className="mt-12 grid overflow-hidden rounded-3xl bg-code sm:grid-cols-2">
      <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-96">
        {rooms.map(({ value: id, photo }) => (
          <Image
            key={id}
            src={`/samples/${photo}`}
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 832px) 392px, 100vw"
            className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${id === value ? "" : "opacity-0"}`}
          />
        ))}
      </div>
      <div className="flex flex-col justify-center p-7 sm:p-9">
        <p className="text-2xl font-medium tracking-[-0.03em] text-balance">Which room would you like?</p>
        <Select
          className="mt-6 w-full"
          label="Room"
          name="room"
          options={roomOptions}
          value={value}
          onValueChange={setValue}
        />
        <p className="mt-4 text-muted">{room.text} This is what you wake up to.</p>
      </div>
    </div>
  );
}

const sailings = {
  "Mallaig to Armadale": ["07:40", "09:00", "10:20", "11:40", "14:10", "16:00", "17:30", "18:40"],
  "Uig to Lochmaddy": ["05:15", "09:40", "11:55", "14:00", "18:10", "20:30"],
  "Uig to Tarbert": ["05:30", "09:20", "12:00", "14:45", "18:00"],
  "Sconser to Raasay": ["08:25", "10:30", "12:55", "15:30", "17:30"],
};

const ferries = Object.entries(sailings).flatMap(([group, times]) =>
  times.map((time) => ({
    value: `${group} ${time}`,
    label: time,
    group,
    detail: Number(time.slice(0, 2)) < 12 ? "Morning" : Number(time.slice(0, 2)) < 17 ? "Afternoon" : "Evening",
  })),
);

export function FerryDemo() {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-code p-7 sm:p-9">
      <p className="text-lg">We&apos;ll meet you at the pier.</p>
      <Select className="w-60" label="Ferry" placeholder="Your ferry" options={ferries} />
    </div>
  );
}
