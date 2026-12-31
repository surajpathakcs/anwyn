"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { changedPart, paintOf } from "@/components/compose/arrange";
import { parts as components } from "@/components/compose/parts";
import type { PartSlug } from "@/content/sections";
import type { Look } from "@/content/sites";
import { useNear } from "./use-near";

const isCalm = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface SiteViewProps {
  parts: readonly PartSlug[];
  look: Look;
  /** The part to go to. A new object goes there again. */
  goal: { part: PartSlug } | null;
}

/**
 * The site itself, running, laid out as wide as the window and drawn as small as its frame. It's only to look at, so
 * the wheel and the Tab key pass it by. Its parts glide to their new places, and it goes to the one that changed.
 */
export function SiteView({ parts, look, goal }: SiteViewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const isNear = useNear(frame);
  const [scale, setScale] = useState(0);
  const last = useRef({ parts, tops: new Map<string, number>() });

  /** The part it's at. Nobody can scroll it by hand, so it can always go back there. */
  const at = useRef<PartSlug>(undefined);

  const goTo = (part: PartSlug | undefined): void => {
    at.current = part;
    const el = frame.current;
    const places = [...(el?.querySelectorAll<HTMLElement>("[data-part]") ?? [])];
    const index = places.findIndex((place) => place.dataset.part === part);
    if (!el || index < 0) return;
    // Heights, since a part that is gliding isn't yet where it will be.
    const top = places.slice(0, index).reduce((sum, place) => sum + place.getBoundingClientRect().height, 0);
    el.scrollTo({ top, behavior: isCalm() ? "instant" : "smooth" });
  };

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const size = new ResizeObserver(() => setScale(el.clientWidth / innerWidth));
    size.observe(el);
    return () => size.disconnect();
  }, []);

  // Parts arrive late and grow, which can stop it on its way.
  const isShown = isNear && scale > 0;
  useEffect(() => {
    if (!isShown || !page.current) return;
    const size = new ResizeObserver(() => goTo(at.current));
    size.observe(page.current);
    return () => size.disconnect();
  }, [isShown]);

  useLayoutEffect(() => {
    const was = last.current;
    const places = [...(frame.current?.querySelectorAll<HTMLElement>("[data-part]") ?? [])];
    if (was.parts !== parts) {
      if (!isCalm())
        for (const place of places) {
          const before = was.tops.get(place.dataset.part ?? "");
          const by = before === undefined ? 0 : before - place.offsetTop;
          const from = before === undefined ? { opacity: 0 } : { translate: `0 ${String(by)}px` };
          if (before === undefined || by)
            place.animate([from, {}], { duration: 440, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
        }
      goTo(changedPart(was.parts, parts));
    }
    // Where they are is read again just before the next change.
    return () => {
      last.current = { parts, tops: new Map(places.map((place) => [place.dataset.part ?? "", place.offsetTop])) };
    };
  }, [parts]);

  useEffect(() => goTo(goal?.part), [goal]);

  return (
    <div
      ref={frame}
      inert
      data-site=""
      style={paintOf(look)}
      className="composed h-[26rem] overflow-hidden rounded-2xl border border-edge bg-background text-foreground transition-colors duration-500 sm:h-[34rem] lg:h-[44rem] lg:rounded-[1.75rem]"
    >
      {isShown ? (
        <div ref={page} className="relative" style={{ zoom: scale }}>
          {parts.map((part) => {
            const Part = components[part];
            return (
              <div key={part} data-part={part}>
                {/* Its own, or this whole piece of the page would go blank while a new part loads. */}
                <Suspense fallback={<div className="min-h-96" />}>
                  <Part />
                </Suspense>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
