"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type ComponentType } from "react";
import type { Slug } from "@/content/pieces";

interface Job {
  slug: Slug;
  job: string;
  name: string;
  Show: ComponentType;
}

// Each is fetched when it's chosen, so the page starts light.
const jobs: Job[] = [
  {
    slug: "markdown",
    job: "Stream an AI answer",
    name: "Markdown and Chat",
    Show: dynamic(() => import("@/app/(docs)/markdown/demo").then((all) => all.MarkdownDemo)),
  },
  {
    slug: "date-picker",
    job: "Choose the dates",
    name: "Date picker",
    Show: dynamic(() => import("@/app/(docs)/date-picker/demo").then((all) => all.StayDemo)),
  },
  {
    slug: "sheet-import",
    job: "Import a spreadsheet",
    name: "Spreadsheet import",
    Show: dynamic(() => import("@/app/(docs)/sheet-import/demo").then((all) => all.SheetImportDemo)),
  },
  {
    slug: "flow",
    job: "Draw a workflow",
    name: "Flow diagram",
    Show: dynamic(() => import("@/app/(docs)/flow/demo").then((all) => all.FlowDemo)),
  },
  {
    slug: "event-calendar",
    job: "Plan the week",
    name: "Event calendar",
    Show: dynamic(() => import("@/app/(docs)/event-calendar/demo").then((all) => all.EventCalendarDemo)),
  },
];

/** What people come to do. Each opens the piece that does it, working. */
export function Jobs() {
  const [at, setAt] = useState(0);
  const { slug, name, Show } = jobs[at];
  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <ul className="lg:sticky lg:top-28 lg:self-start">
        {jobs.map(({ slug, job }, i) => (
          <li key={slug}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => setAt(i)}
              className="cursor-pointer py-1.5 text-left text-2xl leading-tight font-medium tracking-[-0.03em] text-muted transition-colors hover:text-foreground aria-pressed:text-foreground aria-pressed:underline aria-pressed:decoration-accent aria-pressed:decoration-2 aria-pressed:underline-offset-8 sm:text-3xl"
            >
              {job}
            </button>
          </li>
        ))}
      </ul>
      <div className="min-w-0">
        <div key={slug} className="min-h-[40rem] [&>:first-child]:mt-0">
          <Show />
        </div>
        <p className="mt-6 border-t border-rule pt-5 text-muted">
          <Link
            href={`/${slug}`}
            className="text-foreground underline decoration-rule underline-offset-4 hover:decoration-current"
          >
            {name}
          </Link>
          : its code, props and tests
        </p>
      </div>
    </div>
  );
}
