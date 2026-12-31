import type { Metadata } from "next";
import Link from "next/link";
import { h2 } from "@/components/doc";
import { LivePiece, needsWholePage } from "@/components/live-piece";
import { PiecePicture } from "@/components/piece-picture";
import { groups, pieceOf } from "@/content/groups";
import { pieces, type Slug } from "@/content/pieces";

export const metadata: Metadata = {
  title: "All components",
  description: "Every component, by the job it does.",
};

/** A piece to try, and under it the way to its page. The large one opens its group. */
function Card({ slug, large = false }: { slug: Slug; large?: boolean }) {
  const { name, blurb } = pieceOf(slug);
  const picture = (
    <PiecePicture
      slug={slug}
      sizes={large ? "(min-width: 1280px) 712px, 100vw" : "(min-width: 1280px) 344px, (min-width: 640px) 50vw, 100vw"}
    />
  );
  return (
    <li className={`flex min-w-0 flex-col ${large ? "sm:col-span-2 xl:row-span-2" : ""}`}>
      <div
        className={large ? "aspect-square sm:aspect-16/10 xl:aspect-auto xl:flex-1" : "aspect-square sm:aspect-16/10"}
      >
        {needsWholePage(slug) ? (
          <Link href={`/${slug}`} tabIndex={-1} aria-hidden="true" className="live-card block">
            {picture}
          </Link>
        ) : (
          <LivePiece slug={slug}>{picture}</LivePiece>
        )}
      </div>
      <Link
        href={`/${slug}`}
        className="group mt-4 block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <span className={`flex items-center gap-1.5 font-medium ${large ? "text-xl tracking-tight" : ""}`}>
          {name}
          <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </span>
        <span className="mt-1 block text-sm leading-6 text-muted">{blurb}</span>
      </Link>
    </li>
  );
}

export default function ComponentsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-12 pb-24">
      <h1 className="text-4xl font-medium tracking-tight">All {pieces.length} components</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Single parts, like a button. Install once, import anywhere. They work right here, so press things.
      </p>
      <nav aria-label="Groups" className="mt-7">
        <ul className="flex flex-wrap gap-2">
          {groups.map((group) => (
            <li key={group.slug}>
              <a
                href={`#${group.slug}`}
                className="flex min-h-11 items-center gap-2 rounded-full border border-edge px-4 text-sm font-medium transition-colors hover:bg-code"
              >
                {group.name}
                <span className="text-muted tabular-nums">{group.pieces.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {groups.map((group) => (
        <section key={group.slug} aria-labelledby={group.slug}>
          <h2 id={group.slug} className={h2}>
            {group.name}
          </h2>
          <p className="mt-2 text-muted">{group.blurb}</p>
          <ul className="mt-6 grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
            <Card slug={group.face} large />
            {group.pieces
              .filter((slug) => slug !== group.face)
              .map((slug) => (
                <Card key={slug} slug={slug} />
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
