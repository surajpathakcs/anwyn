// The two shapes most pages are made of.
import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 font-medium">{title}</h2>
      {children}
    </section>
  );
}

export interface Line {
  lead: string;
  title: string;
  detail: string;
}

export function Lines({ lines, empty = "Nothing here." }: { lines: Line[]; empty?: string }) {
  if (lines.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {lines.map((line) => (
        <li key={`${line.lead}-${line.title}`} className="grid gap-x-4 py-3 sm:grid-cols-[9rem_1fr]">
          <p className="text-muted tabular-nums">{line.lead}</p>
          <div>
            <p className="font-medium">{line.title}</p>
            <p className="text-muted">{line.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
