import type { Metadata } from "next";
import Link from "next/link";
import { h2 } from "@/components/doc";
import { PiecePicture } from "@/components/piece-picture";
import { groups, pieceOf } from "@/content/groups";
import { pieces } from "@/content/pieces";

export const metadata: Metadata = {
  title: "All components",
  description: "Every component, by the job it does.",
};

export default function ComponentsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-12 pb-24">
      <h1 className="text-4xl font-medium tracking-tight">All {pieces.length} components</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Sorted by the job they do. Each one stands alone, so take a single one or all of them.
      </p>
      {groups.map((group) => (
        <section key={group.slug} aria-labelledby={group.slug}>
          <h2 id={group.slug} className={h2}>
            {group.name}
          </h2>
          <p className="mt-2 text-muted">{group.blurb}</p>
          <ul className="mt-6 grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
            {group.pieces.map((slug) => (
              <li key={slug}>
                <Link
                  href={`/${slug}`}
                  className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  <PiecePicture slug={slug} sizes="(min-width: 1280px) 340px, (min-width: 640px) 50vw, 100vw" />
                  <span className="mt-3 block font-medium">{pieceOf(slug).name}</span>
                  <span className="mt-1 block text-sm leading-6 text-muted">{pieceOf(slug).blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
