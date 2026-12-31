"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { drop, lay } from "./drop";
import { falls } from "./falls";
import { Fit } from "./fit";
import { landing } from "./landing";
import { RollInstall } from "./roll-install";
import { things } from "./things";

/** The huge words, and our components falling past them into a heap that a mouse can throw about. */
export function Hero() {
  const area = useRef<HTMLDivElement>(null);
  const headline = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let isGone = false;
    const begin = () => {
      stop?.();
      if (isGone || !area.current || !headline.current || !words.current) return;
      const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
      stop = (isStill ? lay : drop)(area.current, landing(area.current, headline.current, words.current));
    };
    // Their sizes are only right once the letters have come, and other pieces show on other widths.
    void document.fonts.ready.then(begin);
    const asks = ["(min-width: 40rem)", "(min-width: 64rem)", "(min-width: 80rem)", "(prefers-reduced-motion: reduce)"];
    const changes = asks.map((ask) => matchMedia(ask));
    changes.forEach((ask) => ask.addEventListener("change", begin));
    return () => {
      isGone = true;
      stop?.();
      changes.forEach((ask) => ask.removeEventListener("change", begin));
    };
  }, []);

  return (
    <div className="px-3 pt-3">
      <div className="relative isolate flex flex-col overflow-hidden rounded-[2rem] bg-[#c4532d] px-5 pt-8 text-[#fbeee0] sm:min-h-[calc(100svh-5.5rem)] sm:px-10 sm:pt-9">
        <h1 className="sr-only">React components for real products</h1>
        <div ref={headline} aria-hidden="true" className="@container leading-[0.92] font-semibold tracking-[-0.065em]">
          <div className="max-sm:hidden">
            <Fit start="11.25cqi">React components</Fit>
            <Fit start="12.7cqi">for real products</Fit>
          </div>
          <div className="sm:hidden">
            <Fit start="36.1cqi">React</Fit>
            <Fit start="17.3cqi">components</Fit>
            <Fit start="29.7cqi">for real</Fit>
            <Fit start="23.9cqi">products</Fit>
          </div>
        </div>
        <div className="mt-10 flex flex-col xl:mt-0 xl:min-h-60 xl:flex-1 xl:justify-end xl:pt-6">
          <div ref={words} className="max-w-sm xl:pb-9 xl:[@media(max-height:46rem)]:max-w-[27rem]">
            <p className="text-lg leading-7 text-pretty text-white">
              100+ components, the sections of a site, and a SaaS starter. Loading, errors and empty states are already
              designed. Free in any project.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/components"
                className="flex min-h-13 items-center rounded-full bg-[#fbeee0] px-7 font-medium text-[#a8411f] transition-opacity hover:opacity-85"
              >
                Browse components
              </Link>
              <RollInstall />
            </div>
          </div>
        </div>
        {/* Room for the heap, where it comes under the words. */}
        <div className="h-[33rem] xl:hidden" />
        <div
          ref={area}
          role="group"
          aria-label="Some of the components"
          className="pointer-events-none absolute inset-0"
        >
          {falls.map(({ key, small = "" }) => (
            <div
              key={key}
              data-thing=""
              className={`pointer-events-auto absolute top-0 left-0 w-max origin-top-left cursor-grab opacity-0 select-none active:cursor-grabbing ${small}`}
            >
              {things[key]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
