import Image from "next/image";
import Link from "next/link";
import type { Section } from "@/content/sections";

/** Pictures of sections, each a link to its page. */
export function SectionGallery({ sections }: { sections: readonly Section[] }) {
  return (
    <ul className="mt-6 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {sections.map(({ slug, name, blurb }) => (
        <li key={slug}>
          <Link
            href={`/sections/${slug}`}
            className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <Image
              src={`/sections/${slug}.jpg`}
              alt=""
              width={1280}
              height={860}
              sizes="(min-width: 1024px) 368px, (min-width: 640px) 50vw, 100vw"
              className="rounded-xl border border-rule transition-colors group-hover:border-foreground/25"
            />
            <span className="mt-3 block font-medium">{name}</span>
            <span className="mt-1 block text-sm leading-6 text-muted">{blurb}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
