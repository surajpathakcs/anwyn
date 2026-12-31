import type { Metadata } from "next";
import Link from "next/link";
import { SectionGallery } from "@/components/sections/gallery";
import { families, sections } from "@/content/sections";

export const metadata: Metadata = {
  title: "Sections",
  description: "Whole parts of a page, ready to copy into your project and fill with your own words.",
};

export default function SectionsPage() {
  return (
    <main data-wide className="mx-auto w-full max-w-[88rem] flex-1 px-6 pt-16 pb-32">
      <h1 className="text-4xl font-medium tracking-tight">Sections</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        One part of a page, like pricing. Copy it and make it yours.
      </p>
      <p className="mt-4">
        <Link href="/composer" className="underline decoration-rule underline-offset-4 hover:decoration-current">
          Put a few together in the composer
        </Link>
      </p>
      {families.map(({ slug, name, blurb }) => (
        <section key={slug} aria-labelledby={slug} className="mt-20">
          <h2 id={slug} className="scroll-mt-24 text-2xl font-medium tracking-tight">
            {name}
          </h2>
          <p className="mt-2 text-muted">{blurb}</p>
          <SectionGallery sections={sections.filter((section) => section.family === slug)} />
        </section>
      ))}
    </main>
  );
}
