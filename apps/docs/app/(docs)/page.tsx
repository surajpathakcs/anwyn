import Image from "next/image";
import Link from "next/link";
import { Drawing } from "@/components/blueprint";
import { SectionGallery } from "@/components/sections/gallery";
import { pieces } from "@/content/pieces";
import { sections } from "@/content/sections";
import { templates } from "@/content/templates";

export default function Home() {
  return (
    <main className="flex-1 pb-32 pt-16">
      <div className="mx-auto w-full max-w-[52rem] px-6">
        <h1 className="text-4xl font-medium tracking-tight">Anwyn</h1>
        <p className="mt-4 max-w-md text-lg leading-8 text-muted">
          {pieces.length} crafted pieces for React, from buttons and menus to whole hero sections. Each one is its own
          import, so you only ship what you use.
        </p>
        <pre className="mt-8 inline-block rounded-lg bg-code px-4 py-3 font-mono text-sm">npm i anwyn</pre>

        <h2 className="mt-20 text-sm font-medium uppercase tracking-widest text-muted">Whole pages</h2>
        <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-3">
          {templates.map(({ slug, name, blurb }) => (
            <li key={slug}>
              <Link
                href={`/templates/${slug}`}
                className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <Image
                  src={`/templates/${slug}.jpg`}
                  alt=""
                  width={1440}
                  height={1080}
                  sizes="(min-width: 640px) 256px, 100vw"
                  className="rounded-xl border border-rule transition-colors group-hover:border-foreground/25"
                />
                <span className="mt-3 block font-medium">{name}</span>
                <span className="mt-1 block text-sm leading-6 text-muted">{blurb}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-20 flex items-baseline justify-between">
          <h2 className="text-sm font-medium uppercase tracking-widest text-muted">Sections</h2>
          <Link href="/sections" className="text-sm text-muted transition-colors hover:text-foreground">
            All {sections.length}
          </Link>
        </div>
        <SectionGallery sections={sections.slice(0, 3)} />

        <h2 className="mt-20 text-sm font-medium uppercase tracking-widest text-muted">Components</h2>
      </div>
      <div className="mx-auto w-full max-w-[52rem] px-6">
        <ul className="mt-6 grid gap-5 sm:grid-cols-2">
          {pieces.map(({ slug, name, blurb }) => (
            <li key={slug}>
              <Link
                href={"/" + slug}
                className="blueprint-card group block rounded-xl border border-rule p-3 transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <div className="blueprint-frame">
                  <Drawing slug={slug} />
                </div>
                <div className="mt-3 px-1">
                  <span className="font-medium">{name}</span>
                  <p className="mt-1 text-sm leading-6 text-muted">{blurb}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
