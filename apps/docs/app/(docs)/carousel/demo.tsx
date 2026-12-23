"use client";

import Image from "next/image";
import { Carousel } from "anwyn/carousel";
import "anwyn/carousel.css";

const rooms = [
  { name: "The Loft", photo: "p1018.jpg", line: "Up a ladder, under the slates." },
  { name: "The Stable", photo: "p10.jpg", line: "Thick walls and its own front door." },
  { name: "The Garden Room", photo: "p28.jpg", line: "On the ground floor, by the pines." },
  { name: "The Burn Room", photo: "p15.jpg", line: "You hear the water all night." },
  { name: "The West Room", photo: "p1015.jpg", line: "The largest, and the last to go dark." },
  { name: "The Porch", photo: "p1043.jpg", line: "Boots off, kettle on." },
];

export function RoomsDemo() {
  return (
    <Carousel className="mt-12" label="Rooms">
      {rooms.map(({ name, photo, line }) => (
        <figure key={name}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-code">
            <Image
              src={`/samples/${photo}`}
              alt={name}
              fill
              sizes="(min-width: 640px) 448px, 78vw"
              className="object-cover"
            />
          </div>
          <figcaption className="px-1 pt-3">
            <span className="block text-lg font-medium tracking-[-0.02em]">{name}</span>
            <span className="block text-muted">{line}</span>
          </figcaption>
        </figure>
      ))}
    </Carousel>
  );
}

const walks = [
  { name: "The Quiraing", detail: "3 hours, steep in places" },
  { name: "Fairy Pools", detail: "1 hour, one ford" },
  { name: "Coral Beach", detail: "40 minutes, flat" },
  { name: "Old Man of Storr", detail: "90 minutes, a climb" },
  { name: "Neist Point", detail: "45 minutes, many steps" },
  { name: "Rubha Hunish", detail: "2 hours, boggy" },
  { name: "The shore path", detail: "20 minutes, from the door" },
];

export function WalksDemo() {
  return (
    <div className="mt-6 rounded-3xl bg-code p-6 sm:p-8">
      <p className="mb-2 text-lg">Walks from the house</p>
      <Carousel label="Walks" align="start" size="11rem" gap="0.75rem">
        {walks.map(({ name, detail }) => (
          <div key={name} className="h-32 rounded-2xl bg-background p-4">
            <p className="font-medium text-balance">{name}</p>
            <p className="mt-1 text-sm text-muted tabular-nums">{detail}</p>
          </div>
        ))}
      </Carousel>
    </div>
  );
}
