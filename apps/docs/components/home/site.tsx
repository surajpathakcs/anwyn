"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Code } from "anwyn/code";
import "anwyn/code.css";
import { Menu } from "anwyn/menu";
import "anwyn/menu.css";
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";
import { addressOf, filesOf, menuOf, withPart } from "@/components/compose/arrange";
import { Looks } from "@/components/compose/looks";
import type { PartSlug } from "@/content/sections";
import { looks, nameOf, sites } from "@/content/sites";
import { SiteView } from "./site-view";

const quiet = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

/** The composer, small enough for this page: put the parts of a site in order, choose its look, and take the code. */
export function Site() {
  const [parts, setParts] = useState<readonly PartSlug[]>(sites[0].parts);
  const [look, setLook] = useState(looks[0]);
  const [goal, setGoal] = useState<{ part: PartSlug } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const code = useId();
  const rest = menuOf(parts, (part) => setParts(withPart(parts, part)));
  const chosen = sites.find((site) => site.parts.join() === parts.join());

  return (
    <div>
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="lg:order-2 lg:min-w-0">
          <SiteView parts={parts} look={look} goal={goal} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div role="group" aria-label="Start with" className="flex flex-wrap gap-x-5 lg:flex-col">
            {sites.map((site) => (
              <button
                key={site.slug}
                type="button"
                aria-pressed={site === chosen}
                onClick={() => setParts(site.parts)}
                className="min-h-11 cursor-pointer text-left text-lg font-medium tracking-[-0.02em] text-muted transition-colors hover:text-foreground aria-pressed:text-foreground lg:min-h-10 lg:text-2xl"
              >
                {site.name}
              </button>
            ))}
          </div>

          <div>
            <Sortable
              label="Parts of the site"
              items={parts}
              onItemsChange={setParts}
              keyOf={(part) => part}
              nameOf={nameOf}
              removable
              empty={<p className="py-3 text-muted">Nothing here yet. Add a part to begin.</p>}
            >
              {(part) => (
                <button
                  type="button"
                  onClick={() => setGoal({ part })}
                  className="min-h-11 w-full cursor-pointer truncate text-left underline-offset-4 hover:underline"
                >
                  {nameOf(part)}
                </button>
              )}
            </Sortable>
            {rest.length > 0 ? (
              <Menu
                label="Add a part"
                trigger={
                  <button type="button" className={`min-h-11 cursor-pointer ${quiet}`}>
                    Add a part
                  </button>
                }
                items={rest}
              />
            ) : null}
          </div>

          <div role="group" aria-label="Look" className="flex gap-4 lg:mt-auto">
            <Looks look={look} onLook={setLook} />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button
              aria-expanded={isOpen}
              aria-controls={code}
              disabled={parts.length === 0}
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? "Hide the code" : "Get the code"}
            </Button>
            <Link
              href={`/sections/compose${addressOf({ parts, look })}`}
              prefetch={false}
              className={`flex min-h-11 items-center ${quiet}`}
            >
              Use it full size
            </Link>
          </div>
        </div>
      </div>

      <div
        id={code}
        role="region"
        aria-label="The code of this site"
        inert={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-440 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none ${isOpen && parts.length > 0 ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="min-w-0 overflow-hidden">
          <Code className="mt-6" files={filesOf({ parts, look })} />
        </div>
      </div>
    </div>
  );
}
