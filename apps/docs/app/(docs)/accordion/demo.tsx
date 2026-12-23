"use client";

import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";

const questions = [
  {
    id: "dogs",
    title: "Can we bring the dog?",
    content: "Please do. The two ground floor rooms have a door to the garden, and there is a towel by it for paws.",
  },
  {
    id: "late",
    title: "What if we arrive late?",
    content:
      "The road from the bridge is slow in the dark. Ring from Broadford and we will leave the porch light on, the key in the door and soup on the stove.",
  },
  {
    id: "ferry",
    title: "The ferry is cancelled. What now?",
    content:
      "It happens a few times a winter. Tell us and we will move your night at no cost, or you can come round by the bridge.",
  },
  {
    id: "breakfast",
    title: "When is breakfast?",
    content: "From eight until half past nine: porridge, eggs from next door, and kippers if you ask the night before.",
  },
  {
    id: "wifi",
    title: "Is there wifi?",
    content: "Yes, and it is good in the kitchen. Upstairs it depends on the weather, much like the view.",
  },
];

export function QuestionsDemo() {
  return <Accordion className="mt-12 text-lg" items={questions} defaultValue={["late"]} />;
}

const rooms = [
  {
    id: "loft",
    title: "The loft",
    content: "Up a steep stair. A double bed under the skylight, and a shower shared with nobody.",
  },
  { id: "harbour", title: "Harbour room", content: "Twin beds, and a window seat looking down to the boats." },
  { id: "garden", title: "Garden room", content: "Ground floor, a king bed and its own door outside. Dogs welcome." },
];

export function RoomsDemo() {
  return <Accordion className="mt-6" multiple items={rooms} defaultValue={["loft", "harbour"]} />;
}
