"use client";

import Link from "next/link";
import { useState } from "react";
import { PiecePicture } from "@/components/piece-picture";
import { groups } from "@/content/groups";

/** The groups as a list of large names, with a picture of the one you point at. */
export function Pieces() {
  const [shown, setShown] = useState(1);
  return (
    <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
      <ul>
        {groups.map(({ slug, name, pieces }, i) => (
          <li key={slug} className="border-b border-rule">
            <Link
              href={`/components#${slug}`}
              onPointerEnter={() => setShown(i)}
              onFocus={() => setShown(i)}
              className={`flex items-baseline justify-between gap-4 py-3.5 text-2xl font-medium tracking-[-0.025em] transition-colors ${
                i === shown ? "" : "lg:text-foreground/60"
              }`}
            >
              {name}
              <span className="text-base font-normal tracking-normal text-muted tabular-nums">{pieces.length}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid max-lg:hidden">
        {groups.map(({ slug, face, blurb }, i) => (
          <div
            key={slug}
            aria-hidden={i !== shown}
            className={`col-start-1 row-start-1 transition-opacity duration-300 ${i === shown ? "" : "opacity-0"}`}
          >
            <PiecePicture slug={face} sizes="740px" />
            <p className="mt-4 leading-7 text-muted">{blurb}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
