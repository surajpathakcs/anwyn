"use client";

import { useState } from "react";
import { Questions, type Question } from "anwyn/questions";
import "anwyn/questions.css";

const items: Question[] = [
  {
    id: "room",
    title: "Which room would you like?",
    options: [
      { value: "byre", label: "The Byre", text: "Ground floor, its own door. Dogs welcome." },
      { value: "loft", label: "The Loft", text: "Under the roof, with the long view." },
      { value: "boat", label: "The Boat Room", text: "Ground floor, by the slipway. Dogs welcome." },
    ],
  },
  {
    id: "way",
    title: "How will you get here?",
    text: "So that we know when to put the soup on.",
    other: true,
    options: [
      { value: "bridge", label: "Over the bridge" },
      { value: "mallaig", label: "By the Mallaig ferry" },
    ],
  },
  {
    id: "extras",
    title: "Anything we can have ready?",
    text: "As many as you like.",
    multiple: true,
    other: true,
    optional: true,
    options: [
      { value: "soup", label: "Soup on arrival" },
      { value: "towels", label: "Towels for a wet dog" },
      { value: "cot", label: "A cot" },
      { value: "breakfast", label: "Breakfast before seven" },
    ],
  },
];

export function QuestionsDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="mt-12 panel p-5 sm:p-9 [&>*]:mx-auto [&>*]:max-w-md">
      <div className="min-h-[27rem]">
        <Questions
          key={round}
          aria-label="Before we book"
          items={items}
          // Stands in for a server.
          onDone={() => new Promise((resolve) => setTimeout(resolve, 700))}
        />
      </div>
      <button
        type="button"
        data-page-only=""
        onClick={() => setRound(round + 1)}
        className="mt-3 block min-h-11 w-full cursor-pointer text-start text-sm text-muted underline-offset-4 hover:underline"
      >
        Start again
      </button>
    </div>
  );
}
