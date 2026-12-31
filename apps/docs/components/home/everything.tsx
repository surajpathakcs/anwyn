"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { PiecePicture } from "@/components/piece-picture";
import { groups } from "@/content/groups";
import { pieces, type Slug } from "@/content/pieces";

const of = (slug: Slug) => pieces.find((piece) => piece.slug === slug) ?? pieces[0];

const wide = "(min-width: 64rem)";
const watch = (tell: () => void) => {
  const query = matchMedia(wide);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};

/**
 * Every piece by name, by the job it does. On a phone each group opens; on a wide screen they all are, and the piece
 * you point at is pictured beside them.
 */
export function Everything() {
  const [at, setAt] = useState<Slug>("event-calendar");
  const isWide = useSyncExternalStore(
    watch,
    () => matchMedia(wide).matches,
    () => false,
  );
  const { name, blurb } = of(at);
  return (
    <div className="mt-10 grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="max-lg:border-t max-lg:border-rule lg:columns-3 lg:gap-x-8 xl:columns-4">
        {groups.map((group) => (
          <details
            key={group.slug}
            open={isWide || undefined}
            // The rule for wide screens opens them before React has come.
            className="group break-inside-avoid max-lg:border-b max-lg:border-rule lg:pb-7 lg:details-content:[content-visibility:visible]"
          >
            <summary
              tabIndex={isWide ? -1 : undefined}
              className="flex min-h-14 cursor-pointer list-none items-center justify-between text-lg font-medium tracking-[-0.02em] lg:pointer-events-none lg:min-h-0 lg:pb-1.5 lg:text-sm lg:font-normal lg:tracking-normal lg:text-muted [&::-webkit-details-marker]:hidden"
            >
              {group.name}
              <span aria-hidden="true" className="text-base font-normal text-muted tabular-nums lg:hidden">
                {group.pieces.length}
              </span>
            </summary>
            <ul className="grid grid-cols-2 gap-x-4 pb-4 lg:block lg:pb-0">
              {group.pieces.map((slug) => (
                <li key={slug}>
                  <Link
                    href={`/${slug}`}
                    prefetch={false}
                    onPointerEnter={() => setAt(slug)}
                    onFocus={() => setAt(slug)}
                    className={`flex min-h-11 items-center underline-offset-4 hover:underline lg:min-h-7 lg:font-medium lg:tracking-[-0.01em] ${slug === at ? "lg:underline lg:decoration-accent lg:decoration-2" : ""}`}
                  >
                    {of(slug).name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      {/* The names say it all already, so this is only for the eyes. */}
      <div aria-hidden="true" className="max-lg:hidden">
        <div className="sticky top-24">
          <PiecePicture key={at} slug={at} sizes="352px" className="rounded-[1.25rem] border border-edge" />
          <p className="mt-4 text-lg font-medium tracking-tight">{name}</p>
          <p className="mt-1 leading-7 text-pretty text-muted">{blurb}</p>
        </div>
      </div>
    </div>
  );
}
