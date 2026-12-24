import Image from "next/image";
import Link from "next/link";
import { Drawing } from "@/components/blueprint";
import { SectionGallery } from "@/components/sections/gallery";
import { shelves } from "@/content/pieces";
import { sections } from "@/content/sections";
import { templates } from "@/content/templates";
import { CheckoutCard } from "@/sections/checkout";

const heading = "mt-20 text-sm font-medium uppercase tracking-widest text-muted";

export default function Home() {
  const [everyday, ...others] = shelves;
  return (
    <main className="flex-1 pb-32">
      <div className="mx-auto w-full max-w-[52rem] px-6">
        <h1 className="max-w-2xl text-4xl font-medium tracking-[-0.03em] text-balance">
          Everyday UI that holds up when things go wrong
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-7 text-muted">
          Hand these React components a promise. They carry it through the wait, the failure and the second try. Go on,
          pay: the first card gets refused.
        </p>
        <div className="mt-6">
          <CheckoutCard />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <pre className="rounded-lg bg-code px-4 py-3 font-mono text-sm">npm i anwyn</pre>
          <Link
            href="/sections/checkout"
            className="text-sm text-muted underline decoration-rule underline-offset-4 transition-colors hover:text-foreground"
          >
            Take this checkout
          </Link>
        </div>

        <Shelf {...everyday} />

        <h2 className={heading}>Whole pages</h2>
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

        <div className="flex items-baseline justify-between">
          <h2 className={heading}>Sections</h2>
          <Link href="/sections" className="text-sm text-muted transition-colors hover:text-foreground">
            All {sections.length}
          </Link>
        </div>
        <SectionGallery sections={sections.filter(({ slug }) => slug !== "checkout").slice(0, 3)} />

        {others.map((shelf) => (
          <Shelf key={shelf.name} {...shelf} />
        ))}
      </div>
    </main>
  );
}

function Shelf({ name, pieces }: (typeof shelves)[number]) {
  return (
    <>
      <h2 className={heading}>{name}</h2>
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
    </>
  );
}
