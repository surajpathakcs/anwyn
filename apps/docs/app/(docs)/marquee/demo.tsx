"use client";

import Image from "next/image";
import { Fragment } from "react";
import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";

const makers = [
  { name: "Staffin Smokehouse", photo: "p1050.jpg" },
  { name: "Kilmuir Honey", photo: "p1043.jpg" },
  { name: "Uig Pottery", photo: "p15.jpg" },
  { name: "Trotternish Wool", photo: "p10.jpg" },
  { name: "Morag's Oatcakes", photo: "p28.jpg" },
];

export function MakersDemo() {
  return (
    <Marquee label="Makers on the island" className="mt-12 [--anwyn-marquee-gap:1.75rem]">
      {makers.map(({ name, photo }) => (
        <Fragment key={name}>
          <span className="py-3 text-4xl font-medium tracking-[-0.04em] whitespace-nowrap sm:text-6xl">{name}</span>
          <span className="relative block h-12 w-20 overflow-hidden rounded-full sm:h-16 sm:w-28">
            <Image src={`/samples/${photo}`} alt="" fill sizes="112px" className="object-cover" />
          </span>
        </Fragment>
      ))}
    </Marquee>
  );
}

const notes = [
  [
    ["The stove was still warm at midnight.", "Ailsa, Leeds"],
    ["We saw the eagle from the bath.", "Tom, Cork"],
    ["Breakfast ran to half past ten and nobody minded.", "Priya, Glasgow"],
  ],
  [
    ["Someone had dried my boots.", "Jonas, Bergen"],
    ["The quietest bed I have slept in.", "Mei, London"],
    ["We missed the ferry and were glad of it.", "Lena, Hamburg"],
  ],
];

export function NotesDemo() {
  return (
    <div className="mt-6 space-y-3">
      {notes.map((row, i) => (
        <Marquee key={i} label={`Notes from guests, row ${i + 1}`} speed={i ? -18 : 18} gap="0.75rem" lean={false}>
          {row.map(([words, who]) => (
            <figure key={who} className="w-64 self-stretch rounded-2xl border border-edge p-5">
              <blockquote className="text-lg leading-7 text-balance">{words}</blockquote>
              <figcaption className="mt-3 text-sm text-muted">{who}</figcaption>
            </figure>
          ))}
        </Marquee>
      ))}
    </div>
  );
}
