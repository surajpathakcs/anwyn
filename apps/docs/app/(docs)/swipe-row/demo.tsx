"use client";

import { useState } from "react";
import { SwipeRow } from "anwyn/swipe-row";
import "anwyn/swipe-row.css";

const post = [
  { id: "ailsa", from: "Ailsa", line: "The ferry is late. Keep our supper warm?", time: "18:40" },
  { id: "tom", from: "Tom and Bea", line: "We left a blue scarf in the Loft.", time: "16:05" },
  { id: "butcher", from: "The butcher", line: "Your order will be on the morning van.", time: "14:22" },
  { id: "ines", from: "Inès", line: "Is the Garden Room free the first week of May?", time: "11:58" },
  { id: "sweep", from: "Donald, chimneys", line: "Friday suits me, if it isn't blowing.", time: "09:31" },
  { id: "mum", from: "Mum", line: "Did the hens come through the storm?", time: "08:02" },
];

type Letter = (typeof post)[number];

const icon = (d: string) => (
  <svg width="1.25em" height="1.25em" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const keepIcon = icon("M6 3.5h8v13l-4-3-4 3z");
const laterIcon = icon("M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM10 6.5V10l2.5 1.5");
const deleteIcon = icon("M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6");

export function PostDemo() {
  const [letters, setLetters] = useState<readonly Letter[]>(post);
  const [kept, setKept] = useState<readonly string[]>([]);
  const [last, setLast] = useState<{ said: string; before: readonly Letter[] } | null>(null);

  const remove = (letter: Letter, said: string) => {
    setLast({ said: `${said}: ${letter.from}.`, before: letters });
    setLetters(letters.filter((one) => one !== letter));
  };

  return (
    <div className="mt-12 rounded-3xl bg-code p-4 sm:p-7">
      <p className="px-2 pb-4 text-2xl font-medium tracking-[-0.03em] text-balance">Today&apos;s post</p>
      <ul className="overflow-hidden rounded-2xl bg-background">
        {letters.map((letter) => (
          <li key={letter.id} className="border-b border-rule last:border-b-0">
            <SwipeRow
              className="[--anwyn-swipe-paper:var(--background)]"
              start={[
                {
                  id: "keep",
                  label: kept.includes(letter.id) ? "Unkeep" : "Keep",
                  icon: keepIcon,
                  colour: "good",
                  onSelect: () =>
                    setKept((all) =>
                      all.includes(letter.id) ? all.filter((id) => id !== letter.id) : [...all, letter.id],
                    ),
                },
              ]}
              end={[
                { id: "later", label: "Later", icon: laterIcon, onSelect: () => remove(letter, "Put by for later") },
                {
                  id: "delete",
                  label: "Delete",
                  icon: deleteIcon,
                  colour: "danger",
                  onSelect: () => remove(letter, "Deleted"),
                },
              ]}
            >
              <div className="px-4 py-3.5">
                <p className="flex justify-between gap-3">
                  <span className="font-medium">
                    {letter.from}
                    {kept.includes(letter.id) ? <span className="ml-2 text-sm text-muted">Kept</span> : null}
                  </span>
                  <span className="text-sm text-muted tabular-nums">{letter.time}</span>
                </p>
                <p className="truncate text-muted">{letter.line}</p>
              </div>
            </SwipeRow>
          </li>
        ))}
      </ul>
      <div className="flex min-h-11 items-center justify-between gap-4 px-2 pt-3 text-muted">
        <p aria-live="polite">{last?.said ?? "Swipe a message either way."}</p>
        {last ? (
          <button
            type="button"
            className="min-h-11 font-medium text-foreground underline underline-offset-4"
            onClick={() => {
              setLetters(last.before);
              setLast(null);
            }}
          >
            Undo
          </button>
        ) : null}
      </div>
    </div>
  );
}
