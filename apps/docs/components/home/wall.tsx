"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ToggleGroup } from "anwyn/toggle-group";
import "anwyn/toggle-group.css";
import { pieces, type Slug } from "@/content/pieces";
import { Assistant } from "./assistant";
import { Customer } from "./customer";
import { Invoices } from "./invoices";
import { Revenue } from "./revenue";
import { modes, type Mode } from "./server";

/** A part of the wall, and at its foot the pieces it's made of, which lead to their pages. */
function Part({ slugs, className, children }: { slugs: readonly Slug[]; className: string; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col bg-background ${className}`}>
      <div className="flex-1 p-5 sm:p-7">{children}</div>
      <p className="flex flex-wrap gap-x-4 px-5 pb-2 text-sm sm:px-7">
        {slugs.map((slug) => (
          <Link
            key={slug}
            href={`/${slug}`}
            className="flex min-h-11 items-center text-muted underline decoration-transparent underline-offset-4 transition-colors hover:text-foreground hover:decoration-rule"
          >
            {pieces.find((piece) => piece.slug === slug)?.name}
          </Link>
        ))}
      </p>
    </div>
  );
}

/** What stands in for the table's rows takes the room that five of them have, and is in the middle of it. */
const rows = [
  "min-h-[23rem]",
  "sm:[&_.anwyn-data-table-empty>td]:h-56!",
  "sm:[&_.anwyn-data-table-foot:has(.anwyn-data-table-failed)]:h-68",
  "sm:[&_.anwyn-data-table-foot:has(.anwyn-data-table-failed)]:gap-0!",
  "sm:[&_.anwyn-data-table-foot:has(.anwyn-data-table-failed)]:justify-center",
].join(" ");

/** Four working parts and the server behind them, which a visitor can break. */
export function Wall() {
  const [mode, setMode] = useState<Mode>("working");
  return (
    <section
      aria-label="Components at work"
      className="wall overflow-clip rounded-[1.75rem] border border-edge bg-rule shadow-[0_1px_2px_rgb(0_0_0/0.03),0_24px_60px_-40px_rgb(0_0_0/0.25)]"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-code px-5 py-4 sm:px-7">
        <p aria-hidden="true" className="text-lg font-medium tracking-[-0.02em]">
          The server is
        </p>
        <ToggleGroup
          label="The server is"
          value={mode}
          onValueChange={(value) => {
            const next = modes.find((one) => one.value === value);
            if (next) setMode(next.value);
          }}
          options={modes.map(({ value, label }) => ({ value, label }))}
        />
        <p aria-live="polite" className="text-muted max-sm:min-h-12 max-sm:w-full">
          {modes.find(({ value }) => value === mode)?.about}
        </p>
      </div>
      {/* The gaps are the lines between them. */}
      <div className="mt-px grid gap-px lg:grid-cols-12">
        {/* On a phone it would be longer than the other three together. */}
        <Part slugs={["data-table", "badge"]} className="max-sm:hidden lg:col-span-8">
          <div className={rows}>
            <Invoices key={mode} mode={mode} />
          </div>
        </Part>
        <Part slugs={["form", "input", "choice"]} className="max-sm:order-1 lg:col-span-4">
          <Customer mode={mode} />
        </Part>
        <Part slugs={["chart", "skeleton", "alert", "empty"]} className="lg:col-span-5">
          <div className="h-72">
            <Revenue key={mode} mode={mode} />
          </div>
        </Part>
        <Part slugs={["chat"]} className="max-sm:order-2 lg:col-span-7">
          <Assistant key={mode} mode={mode} />
        </Part>
      </div>
    </section>
  );
}
