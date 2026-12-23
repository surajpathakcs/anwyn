"use client";

import Image from "next/image";
import { useState } from "react";
import { Dock } from "anwyn/dock";
import "anwyn/dock.css";
import { calendar, github, instagram, linkedin, mail, message, resume, x } from "./icons";

const blue = "linear-gradient(#3fb1ff, #0a6cff)";
const green = "linear-gradient(#6be36f, #14c038)";
const sunset = "radial-gradient(circle at 28% 108%, #ffd257 8%, #ff6d3a 32%, #e1306c 56%, #a52fc0 78%, #5a55dc)";

const contacts = [
  { id: "mail", label: "Mail", said: "Opens a new message to you.", tint: blue, icon: mail },
  { id: "message", label: "Messages", said: "Opens a chat with you.", tint: green, icon: message, badge: 2 },
  { id: "calendar", label: "Book a call", said: "Shows the hours you have free.", icon: calendar },
  { id: "github", label: "GitHub", said: "Goes to your code.", tint: "#1b1f24", icon: github, apart: true },
  { id: "linkedin", label: "LinkedIn", said: "Goes to your profile.", tint: "#0a66c2", icon: linkedin },
  { id: "x", label: "X", said: "Goes to your posts.", tint: "#000", icon: x },
  { id: "instagram", label: "Instagram", said: "Goes to your pictures.", tint: sunset, icon: instagram },
  { id: "resume", label: "R\u00e9sum\u00e9", said: "Downloads your r\u00e9sum\u00e9.", icon: resume, apart: true },
];

export function ContactDemo() {
  const [said, setSaid] = useState("Run along the row, then choose one.");
  return (
    <figure className="mt-12">
      <div className="relative isolate flex aspect-[4/5] items-end justify-center overflow-hidden rounded-3xl p-3 sm:aspect-[16/10] sm:p-5">
        <Image
          src="/samples/p1018.jpg"
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 832px) 784px, 100vw"
          className="-z-10 object-cover"
        />
        <Dock
          label="Contact"
          items={contacts.map(({ said: words, ...contact }) => ({ ...contact, onSelect: () => setSaid(words) }))}
        />
      </div>
      <figcaption aria-live="polite" className="mt-4 text-center text-sm text-muted">
        {said}
      </figcaption>
    </figure>
  );
}

export function SideDemo() {
  const [chosen, setChosen] = useState("github");
  return (
    <div className="mt-6 flex justify-start rounded-3xl border border-rule px-6 py-16">
      <Dock
        side="left"
        label="Elsewhere"
        items={contacts
          .filter(({ id }) => ["mail", "github", "linkedin", "x"].includes(id))
          .map(({ id, label, tint, icon }) => ({
            id,
            label,
            tint,
            icon,
            current: id === chosen,
            onSelect: () => setChosen(id),
          }))}
      />
    </div>
  );
}
