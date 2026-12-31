"use client";

import { useState } from "react";
import { openAtFirst, paragraphs, person, type Part } from "./content";
import { Opened } from "./opened";

const every = paragraphs.flat().flatMap((part) => (typeof part === "string" ? [] : [part.id]));
const plain =
  "rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground";

/** The whole site as a few sentences. Some of the words open, and what's behind them comes under the paragraph. */
export function Introduction() {
  const [open, setOpen] = useState<readonly string[]>(openAtFirst);
  const isAllOpen = open.length === every.length;
  const press = (id: string, siblings: Part[]) =>
    setOpen((now) => {
      if (now.includes(id)) return now.filter((other) => other !== id);
      // One at a time in a paragraph, so the words you pressed stay near what they opened.
      return [...now.filter((other) => !siblings.some((part) => typeof part !== "string" && part.id === other)), id];
    });

  return (
    <>
      <div className="mb-10 flex items-baseline justify-between gap-6 text-sm sm:mb-14">
        <h1 className="font-medium">{person.name}</h1>
        <button type="button" className={plain} onClick={() => setOpen(isAllOpen ? [] : every)}>
          {isAllOpen ? "Close everything" : "Open everything"}
        </button>
      </div>
      <div className="space-y-8 sm:space-y-10">
        {paragraphs.map((parts, i) => (
          <div key={i}>
            <p className="text-[1.625rem] leading-[1.42] tracking-[-0.022em] text-pretty sm:text-[2.125rem] sm:leading-[1.4]">
              {parts.map((part) =>
                typeof part === "string" ? (
                  part
                ) : (
                  // Not a <button>: those can't run on from one line to the next.
                  <span
                    key={part.id}
                    role="button"
                    tabIndex={0}
                    aria-expanded={open.includes(part.id)}
                    aria-controls={`about-${part.id}`}
                    className="cursor-pointer box-decoration-clone rounded-sm text-left underline decoration-(--moss)/45 decoration-2 underline-offset-[0.2em] transition-[color,text-decoration-color] duration-300 hover:decoration-(--moss) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground aria-expanded:text-(--moss) aria-expanded:decoration-transparent"
                    onClick={() => press(part.id, parts)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      if (!event.repeat) press(part.id, parts);
                    }}
                  >
                    {part.words}
                  </span>
                ),
              )}
            </p>
            {parts.map((part) =>
              typeof part === "string" ? null : (
                <Opened
                  key={part.id}
                  id={part.id}
                  isOpen={open.includes(part.id)}
                  label={part.words}
                  what={part.opens}
                />
              ),
            )}
          </div>
        ))}
      </div>
    </>
  );
}
