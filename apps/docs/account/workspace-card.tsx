"use client";

import type { ReactNode } from "react";
import { Avatar } from "anwyn/avatar";
import "anwyn/avatar.css";
import { money } from "./plans";

export interface CardPerson {
  /** Their address, which tells them apart. */
  id: string;
  name: string;
}
interface WorkspaceCardProps {
  company: string;
  name: string;
  /** What it will be used for, which decides the invoices shown. */
  use: string;
  people: readonly CardPerson[];
  /** Such as "Team, free for 14 days". */
  plan: string;
  /** Everything is in place. */
  isReady: boolean;
}

interface Sent {
  client: string;
  what: string;
  /** In pence. */
  amount: number;
  state: string;
}
const work: Record<string, Sent[]> = {
  design: [
    { client: "Harbour Hotel", what: "Signs for the front", amount: 184_000, state: "Paid" },
    { client: "Anchor Café", what: "New menu", amount: 42_000, state: "Due Friday" },
    { client: "Skye Pottery", what: "Spring posters", amount: 65_000, state: "Late" },
  ],
  software: [
    { client: "Moor & Sons", what: "Booking page", amount: 320_000, state: "Paid" },
    { client: "Harbour Hotel", what: "Room search", amount: 145_000, state: "Due Friday" },
    { client: "Skye Pottery", what: "Online shop", amount: 98_000, state: "Late" },
  ],
  advice: [
    { client: "Anchor Café", what: "Two days' planning", amount: 90_000, state: "Paid" },
    { client: "Moor & Sons", what: "Staff training", amount: 56_000, state: "Due Friday" },
    { client: "Tern Books", what: "Yearly review", amount: 38_000, state: "Late" },
  ],
  other: [
    { client: "Tern Books", what: "New shelves", amount: 74_000, state: "Paid" },
    { client: "Harbour Hotel", what: "Summer garden", amount: 126_000, state: "Due Friday" },
    { client: "Anchor Café", what: "Oven repair", amount: 21_500, state: "Late" },
  ],
};

const ease = "duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none";

interface WordsProps {
  children: ReactNode;
  bar: string;
  wait?: number;
  /** At the end of its line. */
  isEnd?: boolean;
}
/** A soft bar until there are words for it. The bar draws back as the words come in. */
function Words({ children, bar, wait = 0, isEnd = false }: WordsProps) {
  const has = Boolean(children);
  const style = { transitionDelay: `${String(wait)}ms` };
  return (
    <span className="relative block min-w-0">
      <span
        style={style}
        className={`absolute inset-y-[0.3em] max-w-full rounded-full bg-foreground/8 transition-[scale,opacity] ${ease} ${isEnd ? "right-0 origin-right" : "left-0 origin-left"} ${bar} ${has ? "scale-x-50 opacity-0" : ""}`}
      />
      <span
        style={style}
        className={`block truncate transition-[opacity,translate] ${ease} ${has ? "" : "translate-y-1 opacity-0"}`}
      >
        {children || "\u00a0"}
      </span>
    </span>
  );
}

function Tick({ shown }: { shown: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4" aria-hidden="true">
      <path
        d="m3.500 8.500 3 3 6-7"
        pathLength={1}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 1"
        className={`transition-[stroke-dashoffset] delay-300 ${ease}`}
        style={{ strokeDashoffset: shown ? 0 : 1, opacity: shown ? 1 : 0 }}
      />
    </svg>
  );
}

/** Their workspace as it will be, filling in while they tell us about it. A picture: the form says it all in words. */
export function WorkspaceCard({ company, name, use, people, plan, isReady }: WorkspaceCardProps) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  const mark = company.trim().charAt(0).toUpperCase();
  const invoices = work[use] as Sent[] | undefined;
  return (
    <div
      aria-hidden="true"
      className={`w-full max-w-md rounded-3xl bg-background text-foreground transition-[rotate,scale,translate,box-shadow] duration-900 ease-[cubic-bezier(0.3,1.35,0.5,1)] select-none motion-reduce:transition-none ${
        isReady
          ? "scale-[1.03] shadow-[0_2px_4px_rgb(0_0_0/0.08),0_40px_80px_-24px_rgb(0_0_0/0.55)]"
          : "translate-y-2 -rotate-2 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_20px_44px_-18px_rgb(0_0_0/0.45)]"
      }`}
    >
      <div className="flex items-center gap-3 border-b border-border px-6 py-4">
        <span className="relative grid size-9 flex-none place-items-center overflow-hidden rounded-xl bg-foreground/8">
          <span
            className={`absolute inset-0 rounded-xl bg-foreground transition-[scale,opacity] ${ease} ${mark ? "" : "scale-50 opacity-0"}`}
          />
          <span
            key={mark}
            className={`relative font-medium text-background transition-[opacity,translate] ${ease} starting:translate-y-3 starting:opacity-0`}
          >
            {mark}
          </span>
        </span>
        <span className="min-w-0 flex-1 font-medium tracking-[-0.01em]">
          <Words bar="w-32">{company.trim()}</Words>
        </span>
        <span className="relative size-9 flex-none">
          <span className="absolute inset-0 rounded-full border border-dashed border-foreground/20" />
          <span className={`absolute inset-0 transition-[scale,opacity] ${ease} ${first ? "" : "scale-50 opacity-0"}`}>
            <Avatar name={name.trim() || " "} className="text-[0.875rem]" />
          </span>
        </span>
      </div>

      <div className="px-6 pt-6 pb-5">
        <p className="text-2xl font-medium tracking-[-0.03em]">
          <Words bar="w-56">{first ? `Good morning, ${first}` : ""}</Words>
        </p>

        <div className="mt-5 grid">
          {[0, 1, 2].map((row) => {
            const invoice = invoices?.[row];
            return (
              <div key={row} className="flex items-center gap-4 border-t border-border py-3.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span key={use} className="block font-medium">
                    <Words bar={["w-28", "w-36", "w-24"][row]} wait={row * 90}>
                      {invoice?.client}
                    </Words>
                  </span>
                  <span className="block text-muted-foreground">
                    <Words bar={["w-20", "w-16", "w-24"][row]} wait={row * 90 + 40}>
                      {invoice?.what}
                    </Words>
                  </span>
                </span>
                <span className="w-24 flex-none text-end tabular-nums">
                  <span key={use} className="block font-medium">
                    <Words isEnd bar={["w-16", "w-12", "w-14"][row]} wait={row * 90 + 60}>
                      {invoice ? money(invoice.amount) : null}
                    </Words>
                  </span>
                  <span className="block text-muted-foreground">
                    <Words isEnd bar={["w-10", "w-16", "w-10"][row]} wait={row * 90 + 100}>
                      {invoice?.state}
                    </Words>
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex min-h-14 items-center justify-between gap-4 border-t border-border pt-4 text-sm">
          <span className="flex min-w-0 items-center">
            {people.slice(0, 5).map((person, i) => (
              <span
                key={person.id}
                style={{ transitionDelay: `${String(i * 60)}ms`, zIndex: 9 - i }}
                className={`relative -mr-2 rounded-full ring-2 ring-background transition-[opacity,scale,translate] ${ease} starting:translate-x-4 starting:scale-50 starting:opacity-0`}
              >
                <Avatar name={person.name} className="block text-[0.8125rem]" />
              </span>
            ))}
            {people.length > 5 ? (
              <span className="ml-4 text-muted-foreground tabular-nums">+{people.length - 5}</span>
            ) : null}
            {Array.from({ length: Math.max(0, 3 - people.length) }, (_, i) => (
              <span
                key={i}
                className="relative -mr-2 size-9 rounded-full border border-dashed border-foreground/20 bg-background"
              />
            ))}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <span className="min-w-24 text-right">
              <Words bar="w-24">{plan}</Words>
            </span>
            {isReady ? <Tick shown /> : null}
          </span>
        </div>
      </div>
    </div>
  );
}
