"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type MouseEvent } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Code } from "anwyn/code";
import "anwyn/code.css";
import { Menu } from "anwyn/menu";
import "anwyn/menu.css";
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";
import type { PartSlug } from "@/content/sections";
import { nameOf, sites } from "@/content/sites";
import { addressOf, filesOf, menuOf, paintOf, readSite, withPart, type Arrangement } from "./arrange";
import { Looks } from "./looks";
import { parts as components } from "./parts";

const title = "text-sm text-muted";
const pace = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
const partId = (part: PartSlug): string => `part-${part}`;
const goTo = (part: PartSlug): void => document.getElementById(partId(part))?.scrollIntoView({ behavior: pace() });

/** Beside both menus the site is narrower than the window its parts ask about, so its gaps and headings are smaller. */
const snug =
  "lg:max-[88rem]:[--spacing:0.2rem] lg:max-[88rem]:[--text-5xl:2.5rem] lg:max-[88rem]:[--text-6xl:2.875rem] lg:max-[88rem]:[--text-7xl:3.625rem] lg:max-[88rem]:[--text-8xl:4.75rem]";

/** Links stay within the site, since it isn't a real one yet. */
function stay(event: MouseEvent<HTMLElement>): void {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link) return;
  event.preventDefault();
  if (link.hash.length > 1) event.currentTarget.querySelector(link.hash)?.scrollIntoView({ behavior: pace() });
}

/** A site put together from the sections: choose the parts and the look, and take the code. */
export function Composer() {
  const query = useSearchParams();
  const [{ parts, look }, setSite] = useState(() => readSite(query));
  /** The address follows, so that it can be sent to someone, or come back to. */
  const arrange = (next: Arrangement): void => {
    setSite(next);
    history.replaceState(null, "", location.pathname + addressOf(next) + location.hash);
  };
  const setParts = (next: readonly PartSlug[]): void => arrange({ parts: next, look });
  const [arranging, setArranging] = useState(false); // on a phone the list waits behind a button
  const site = sites.find((each) => each.parts.join() === parts.join());

  /** The part that was just added. It's gone to once it's there. */
  const [added, setAdded] = useState<{ part: PartSlug } | null>(null);
  useEffect(() => {
    if (added) goTo(added.part);
  }, [added]);
  const add = (part: PartSlug): void => {
    setParts(withPart(parts, part));
    setAdded({ part });
  };
  const rest = menuOf(parts, add);

  // Next keeps this page as it was when someone leaves it. If they come back by another address, that is what counts.
  useEffect(() => {
    // One of our own changes can arrive here late, when the address is already further on.
    if (query.toString() !== new URLSearchParams(location.search).toString()) return;
    const asked = readSite(query);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address isn't React's, and it has changed
    setSite((was) => (addressOf(was) === addressOf(asked) ? was : asked));
  }, [query]);

  return (
    <div className="grid gap-x-6 gap-y-8 xl:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-7 self-start xl:sticky xl:top-14 xl:max-h-[calc(100dvh-3.5rem)] xl:-mx-2 xl:overflow-y-auto xl:px-2 xl:py-5 xl:[scrollbar-width:thin]">
        <div className="flex flex-wrap gap-x-12 gap-y-7 xl:flex-col">
          <div role="group" aria-labelledby="start-with">
            <p id="start-with" className={title}>
              Start with
            </p>
            <div className="mt-2 flex flex-wrap gap-x-6 xl:flex-col">
              {sites.map((each) => (
                <button
                  key={each.slug}
                  type="button"
                  aria-pressed={each === site}
                  onClick={() => setParts(each.parts)}
                  className="cursor-pointer py-1 text-left text-xl font-medium tracking-tight text-foreground/60 transition-colors hover:text-foreground aria-pressed:text-foreground"
                >
                  {each.name}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-labelledby="look">
            <p id="look" className={title}>
              Look
            </p>
            <div className="mt-3 flex gap-3 xl:gap-2">
              <Looks look={look} onLook={(next) => arrange({ parts, look: next })} />
            </div>
          </div>
        </div>

        <div className="flex gap-6 xl:hidden">
          <button
            type="button"
            aria-expanded={arranging}
            onClick={() => setArranging(!arranging)}
            className="cursor-pointer underline decoration-rule underline-offset-4"
          >
            {arranging ? "Done with the parts" : "Change the parts"}
          </button>
          <a href="#code" className="underline decoration-rule underline-offset-4">
            Get the code
          </a>
        </div>
        <div className={arranging ? "max-w-md" : "max-xl:hidden"}>
          <div className="flex items-baseline justify-between">
            <p className={title}>Parts</p>
            {rest.length > 0 ? (
              <Menu
                label="Add a part"
                align="end"
                trigger={
                  <button
                    type="button"
                    className="cursor-pointer text-sm underline decoration-rule underline-offset-4 hover:decoration-current"
                  >
                    Add a part
                  </button>
                }
                items={rest}
              />
            ) : null}
          </div>
          <Sortable
            className="mt-3"
            label="Parts of the site"
            items={parts}
            onItemsChange={setParts}
            keyOf={(part) => part}
            nameOf={nameOf}
            removable
            empty={<p className="text-muted">Nothing here yet. Add a part to begin.</p>}
          >
            {(part) => (
              <button
                type="button"
                onClick={() => goTo(part)}
                className="w-full cursor-pointer truncate text-left underline-offset-4 hover:underline"
              >
                {nameOf(part)}
              </button>
            )}
          </Sortable>
          <Button href="#code" className="mt-3 w-full">
            Get the code
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        <div
          role="region"
          aria-label="The site you've put together"
          onClickCapture={stay}
          style={paintOf(look)}
          className={`composed ${snug} min-h-96 overflow-clip rounded-2xl border border-edge bg-background text-foreground max-sm:-mx-6 max-sm:rounded-none max-sm:border-x-0`}
        >
          {parts.map((part, i) => {
            const Part = components[part];
            return (
              <div key={part} id={partId(part)} className="scroll-mt-[3.5rem]">
                <div className="arrive" style={{ animationDelay: `${i * 70}ms` }}>
                  {/* Its own, or the whole composer would go blank while a new part loads. */}
                  <Suspense fallback={<div className="min-h-96" />}>
                    <Part />
                  </Suspense>
                </div>
              </div>
            );
          })}
        </div>
        {parts.length > 0 ? (
          <div id="code" className="scroll-mt-24 pt-14">
            <h2 className="text-3xl font-medium tracking-[-0.03em]">Take this site with you</h2>
            <p className="mt-3 max-w-xl leading-7 text-muted">
              One command brings the parts as files of your own, with their words and prices together at the top to
              change. Then paste the page and its colours.
            </p>
            <Code className="mt-6" files={filesOf({ parts, look })} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
