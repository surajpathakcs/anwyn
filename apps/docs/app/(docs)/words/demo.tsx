"use client";

import { useState } from "react";
import { Words, type WordsEffect, type WordsMark } from "anwyn/words";
import "anwyn/words.css";

const guests = ["writers", "walkers", "two", "the dog"];

export function WordsHero() {
  return (
    <p className="mt-12 text-4xl leading-[1.45] font-medium tracking-[-0.03em] sm:text-7xl sm:leading-[1.35]">
      A room for
      <br />
      <Words loop every={2.2}>
        {guests}
      </Words>
    </p>
  );
}

const lines: { effect: WordsEffect; mark?: WordsMark; before: string; words: string[]; after: string; says: string }[] =
  [
    {
      effect: "ink",
      before: "Written on",
      words: ["paper", "a postcard", "the wall"],
      after: "",
      says: "Lands in the thick of the letters, runs along the fibres, and dries to its edge.",
    },
    {
      effect: "sand",
      before: "Beaches of",
      words: ["shell", "white sand", "stones"],
      after: "",
      says: "The wind takes it from the first letter on. What it carries comes down as the next word.",
    },
    {
      effect: "type",
      before: "Dear",
      words: ["Agnes", "Mr Sinclair", "whoever has the key"],
      after: ",",
      says: "Selected and typed over, at a person's pace. Now and then a finger slips.",
    },
    {
      effect: "mark",
      before: "Breakfast at",
      words: ["eight", "nine", "whenever"],
      after: "",
      says: "A felt tip, drawn anew for each word.",
    },
    {
      effect: "mark",
      mark: "around",
      before: "Bring",
      words: ["boots", "a jumper", "a book"],
      after: "",
      says: "The same pen, once round.",
    },
    {
      effect: "mark",
      mark: "over",
      before: "The boat leaves at",
      words: ["7.40", "9.15", "noon"],
      after: "",
      says: "A broad tip, over the words.",
    },
    {
      effect: "scramble",
      before: "The gate opens with",
      words: ["heron", "otter", "gannet"],
      after: "",
      says: "Letters on the wheels of a lock. Each clicks when it's found.",
    },
  ];

export function WordsLines() {
  return (
    <ul className="mt-8 border-t border-rule">
      {lines.map(({ effect, mark, before, words, after, says }) => (
        <li key={effect + (mark ?? "")} className="border-b border-rule py-7">
          <p className="text-[1.65rem] leading-[1.45] font-medium tracking-[-0.02em] sm:text-4xl sm:leading-[1.4]">
            {before}{" "}
            <Words effect={effect} mark={mark} loop>
              {words}
            </Words>
            {after}
          </p>
          <p className="mt-3 text-sm text-muted">
            <code className="text-foreground">{mark ? `mark="${mark}"` : effect}</code>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            {says}
          </p>
        </li>
      ))}
    </ul>
  );
}

const states = ["Not saved", "Saving", "Saved"];

export function WordsStatus() {
  const [at, setAt] = useState(0);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
      <button
        type="button"
        onClick={() => setAt((at + 1) % states.length)}
        className="min-h-11 rounded-full border border-edge px-5 text-sm"
      >
        Next state
      </button>
      <p className="text-2xl">
        The letter is: <Words effect="scramble">{states[at].toLowerCase()}</Words>
      </p>
    </div>
  );
}
