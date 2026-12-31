import Image from "next/image";
import type { Project } from "./content";

/** A photograph of where it's used, with a piece of the thing itself lying on it. */
export function ProjectView({ project }: { project: Project }) {
  const { name, year, text, did, link, photo, piece } = project;
  return (
    <article>
      <div className="relative aspect-4/5 overflow-hidden rounded-2xl sm:aspect-16/9">
        <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 896px) 816px, 100vw" className="object-cover" />
        <div className="absolute right-4 bottom-4 left-4 rounded-2xl bg-background p-5 shadow-xl shadow-black/15 sm:right-8 sm:bottom-8 sm:left-auto sm:w-72">
          <p className="text-sm font-medium">{piece.title}</p>
          <dl className="mt-3">
            {piece.rows.map(([term, value]) => (
              <div key={term + value} className="flex items-baseline justify-between border-t border-border py-2.5">
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="text-xl tracking-[-0.02em] tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-(--moss)" aria-hidden="true" />
            {piece.foot}
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-x-12 gap-y-5 sm:grid-cols-[3fr_2fr]">
        <div>
          <h2 className="font-medium">
            {name} <span className="ml-2 font-normal text-muted-foreground tabular-nums">{year}</span>
          </h2>
          <p className="mt-2 leading-7 text-pretty text-muted-foreground">{text}</p>
        </div>
        <div>
          <ul className="space-y-1.5 text-sm leading-6 text-muted-foreground">
            {did.map((one) => (
              <li key={one}>{one}</li>
            ))}
          </ul>
          <a
            href={link.href}
            className="mt-4 inline-block text-sm underline decoration-border underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
          >
            {link.words}
          </a>
        </div>
      </div>
    </article>
  );
}
