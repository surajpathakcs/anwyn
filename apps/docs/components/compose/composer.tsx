"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Code } from "anwyn/code";
import "anwyn/code.css";
import { Menu } from "anwyn/menu";
import "anwyn/menu.css";
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";
import { families, pageParts, type PartSlug } from "@/content/sections";
import { codeOf, looks, nameOf, sites, type Look } from "@/content/sites";
import { parts as components } from "./parts";

const title = "text-sm text-muted";
const pace = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
const partId = (part: PartSlug): string => `part-${part}`;

const paint = ({ light, dark, serif }: Look): CSSProperties =>
  ({
    "--background": `light-dark(${light.background}, ${dark.background})`,
    "--foreground": `light-dark(${light.foreground}, ${dark.foreground})`,
    "--muted": `light-dark(${light.muted}, ${dark.muted})`,
    "--rule": `light-dark(${light.rule}, ${dark.rule})`,
    "--site-button": `light-dark(${light.button}, ${dark.button})`,
    fontFamily: serif ? "var(--font-newsreader), Georgia, serif" : undefined,
  }) as CSSProperties;

/** Links stay within the site, since it isn't a real one yet. */
function stay(event: MouseEvent<HTMLElement>): void {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link) return;
  event.preventDefault();
  if (link.hash.length > 1) event.currentTarget.querySelector(link.hash)?.scrollIntoView({ behavior: pace() });
}

/** A site put together from the sections: choose the parts and the look, and take the code. */
export function Composer() {
  const [parts, setParts] = useState<readonly PartSlug[]>(sites[0].parts);
  const [look, setLook] = useState(looks[0]);
  const [arranging, setArranging] = useState(false); // on a phone the list waits behind a button
  const added = useRef<PartSlug>(undefined);
  const rest = pageParts.filter(({ slug }) => !parts.includes(slug));
  const site = sites.find((each) => each.parts.join() === parts.join());

  const goTo = (part: PartSlug): void =>
    document.getElementById(partId(part))?.scrollIntoView({
      behavior: pace(),
    });

  const add = (part: PartSlug): void => {
    added.current = part;
    // A header goes first, and a footer stays last.
    if (part === "header") setParts([part, ...parts]);
    else setParts(parts.at(-1) === "footer" ? [...parts.slice(0, -1), part, "footer"] : [...parts, part]);
  };

  useEffect(() => {
    if (added.current) goTo(added.current);
    added.current = undefined;
  }, [parts]);

  return (
    <div className="grid gap-x-10 gap-y-8 xl:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-7 self-start xl:sticky xl:top-14 xl:max-h-[calc(100dvh-3.5rem)] xl:-mx-2 xl:overflow-y-auto xl:px-2 xl:py-5 xl:[scrollbar-width:thin]">
        <div className="flex flex-wrap gap-x-12 gap-y-7 xl:flex-col">
          <div role="group" aria-labelledby="start-with">
            <p id="start-with" className={title}>
              Start with
            </p>
            <div className="mt-2 flex gap-x-6 xl:flex-col">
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
            <div className="mt-3 flex gap-3">
              {looks.map((each) => (
                <button
                  key={each.slug}
                  type="button"
                  aria-pressed={each === look}
                  onClick={() => setLook(each)}
                  style={paint(each)}
                  className="group cursor-pointer text-xs"
                >
                  <span className="grid size-12 place-items-center rounded-full border border-foreground/15 bg-background text-lg font-medium text-foreground outline-offset-2 outline-foreground group-aria-pressed:outline-2">
                    Aa
                  </span>
                  <span className="mt-2 block text-center font-sans">{each.name}</span>
                </button>
              ))}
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
                items={families.flatMap((family) => {
                  const own = rest.filter((section) => section.family === family.slug);
                  return own.length === 0
                    ? []
                    : [
                        { type: "heading" as const, label: family.name },
                        ...own.map(({ slug, name }) => ({ id: slug, label: name, onSelect: () => add(slug) })),
                      ];
                })}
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
          style={paint(look)}
          className="composed min-h-96 overflow-clip rounded-2xl border border-edge bg-background text-foreground max-sm:-mx-6 max-sm:rounded-none max-sm:border-x-0"
        >
          {parts.map((part, i) => {
            const Part = components[part];
            return (
              <div key={part} id={partId(part)} className="scroll-mt-14">
                <div className="arrive" style={{ animationDelay: `${i * 70}ms` }}>
                  <Part />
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
            <Code className="mt-6" files={codeOf(parts, look).map((file) => ({ ...file, lang: langs[file.name] }))} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

const langs: Record<string, "bash" | "tsx" | "css"> = {
  Terminal: "bash",
  "page.tsx": "tsx",
  "globals.css": "css",
  ".env.local": "bash",
};
