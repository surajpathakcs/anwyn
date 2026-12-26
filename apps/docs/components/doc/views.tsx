"use client";

import { useState, type ReactNode } from "react";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

/** The pieces whose size matters: worth seeing on a phone, or with a page to themselves. */
export type Roomy =
  "board" | "chat" | "data-grid" | "data-table" | "event-calendar" | "flow" | "markdown" | "sheet-import";

/** A large piece as it is on this page, as it is on a phone, and a way to open it alone. */
export function Views({ slug, children }: { slug: Roomy; children: ReactNode }) {
  const [phone, setPhone] = useState(false);
  const src = `/frames/pieces/${slug}`;
  return (
    <div className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <Tabs
          label="Where to see it"
          value={phone ? "phone" : "here"}
          onValueChange={(id) => setPhone(id === "phone")}
          tabs={[
            { id: "here", label: "Here" },
            { id: "phone", label: "On a phone" },
          ]}
          className="text-sm"
        />
        <a href={src} target="_blank" rel="noreferrer" className="py-3 text-sm text-muted hover:text-foreground">
          Open on its own page
        </a>
      </div>
      {phone ? (
        <iframe
          src={src}
          title="The same component on a phone"
          className="mx-auto my-6 block h-[46rem] w-full max-w-[390px] rounded-[2rem] border border-rule bg-background"
        />
      ) : (
        children
      )}
    </div>
  );
}
