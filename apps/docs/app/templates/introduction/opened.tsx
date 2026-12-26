import type { ReactNode } from "react";
import { Copy } from "anwyn/copy";
import { Timeline } from "anwyn/timeline";
import "anwyn/copy.css";
import "anwyn/timeline.css";
import { person, type Opening } from "./content";
import { ProjectView } from "./project";

const link =
  "underline decoration-border underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground";

function inside(what: Opening): ReactNode {
  switch (what.kind) {
    case "project":
      return <ProjectView project={what} />;
    case "jobs":
      return <Timeline label="Where I've worked" items={what.items} />;
    case "notes":
      return (
        <ul className="border-t border-border">
          {what.items.map((note) => (
            <li key={note.href} className="border-b border-border">
              <a
                href={note.href}
                className="group grid gap-x-8 gap-y-1 py-5 focus-visible:outline-2 focus-visible:outline-foreground sm:grid-cols-[1fr_auto]"
              >
                <span className="font-medium decoration-border underline-offset-4 group-hover:underline">
                  {note.title}
                </span>
                <span className="text-sm text-muted-foreground sm:text-right">{note.when}</span>
                <span className="text-muted-foreground max-sm:order-first max-sm:hidden">{note.text}</span>
              </a>
            </li>
          ))}
        </ul>
      );
    case "write":
      return (
        <div className="max-w-xl">
          <p className="text-lg leading-8 text-muted-foreground">{what.text}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 text-lg">
            <a href={`mailto:${person.email}`} className={link}>
              {person.email}
            </a>
            <Copy value={person.email}>Copy</Copy>
          </p>
          <p className="mt-6 flex gap-6">
            {what.elsewhere.map(({ words, href }) => (
              <a key={href} href={href} className={link}>
                {words}
              </a>
            ))}
          </p>
        </div>
      );
  }
}

/** Makes room for itself under the paragraph, and gives it back. */
export function Opened({ id, isOpen, label, what }: { id: string; isOpen: boolean; label: string; what: Opening }) {
  return (
    <div
      id={`about-${id}`}
      role="region"
      aria-label={label}
      inert={!isOpen}
      className={`grid transition-[grid-template-rows,opacity] duration-600 ease-[cubic-bezier(0.3,0.1,0.1,1)] motion-reduce:transition-none ${
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="pt-8 pb-6 sm:pt-10">{inside(what)}</div>
      </div>
    </div>
  );
}
