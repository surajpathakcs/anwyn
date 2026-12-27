"use client";

import Link from "next/link";
import { useState } from "react";
import { PiecePicture } from "@/components/piece-picture";
import { groups } from "@/content/groups";
import { pieces, type Slug } from "@/content/pieces";

const of = (slug: Slug) => pieces.find((piece) => piece.slug === slug) ?? pieces[0];

/** Every piece by name. On a wide screen, the one you point at is pictured beside them. */
export function Everything() {
  const [at, setAt] = useState<Slug>("event-calendar");
  const { name, blurb } = of(at);
  return (
    <div className="mt-14 grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <dl className="border-t border-rule">
        {groups.map((group) => (
          <div key={group.slug} className="border-b border-rule py-7">
            <dt className="text-sm text-muted">{group.name}</dt>
            <dd className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xl font-medium tracking-[-0.02em] sm:text-2xl">
              {group.pieces.map((slug) => (
                <Link
                  key={slug}
                  href={`/${slug}`}
                  onPointerEnter={() => setAt(slug)}
                  onFocus={() => setAt(slug)}
                  className={`py-0.5 underline-offset-[6px] hover:underline ${slug === at ? "lg:underline lg:decoration-accent lg:decoration-2" : ""}`}
                >
                  {of(slug).name}
                </Link>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      {/* The names say it all already, so this is only for the eyes. */}
      <div aria-hidden="true" className="max-lg:hidden">
        <div className="sticky top-28">
          <PiecePicture key={at} slug={at} sizes="480px" className="rounded-[1.25rem] border border-edge" />
          <p className="mt-5 text-xl font-medium tracking-tight">{name}</p>
          <p className="mt-1 leading-7 text-pretty text-muted">{blurb}</p>
        </div>
      </div>
    </div>
  );
}
