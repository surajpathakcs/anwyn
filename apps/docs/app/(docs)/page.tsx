import Image from "next/image";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import { Composer } from "@/components/home/composer";
import { Pieces } from "@/components/home/pieces";
import { facts, kB } from "@/content/facts";
import { pieces } from "@/content/pieces";
import { templates } from "@/content/templates";

// Only for the looks with a serif, so it waits until one is chosen.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", preload: false });

const h2 = "text-3xl font-medium tracking-[-0.03em] sm:text-4xl";
const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";
const card = "group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4";

const checks = [
  { fact: "No dependencies", about: "It needs React 19 or later, and brings no other package with it." },
  { fact: `${kB(facts.middle)} or less`, about: "The size of half the components. Only what you import is sent." },
  {
    fact: `${facts.allTests.toLocaleString("en-GB")} tests`,
    about: "Written for the components, and counted from the code.",
  },
];

/** What the library is for, by doing it. How to use it is on Get started. */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[88rem] flex-1 px-6 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6 pt-14 pb-12 sm:pb-12 xl:pb-6">
        <h1 className="text-[3.25rem] leading-none font-medium tracking-[-0.05em] text-balance sm:text-8xl">
          Put a site together
        </h1>
        <p className="max-w-sm text-lg leading-7 text-pretty text-muted">
          React components, and whole sections made from them. Choose the parts, change the look, take the code.
        </p>
      </div>

      <div className={newsreader.variable}>
        <Composer />
      </div>

      <section aria-labelledby="pieces" className="mt-32 sm:mt-48">
        <h2 id="pieces" className={h2}>
          Or take one small piece
        </h2>
        <p className="mt-3 mb-10 max-w-xl leading-7 text-muted">
          The sections are made of these. Each of the {pieces.length} works alone, with{" "}
          <code className="whitespace-nowrap">npm i anwyn</code>.{" "}
          <Link href="/start" className={`text-foreground ${link}`}>
            Get started
          </Link>
        </p>
        <Pieces />
      </section>

      <section aria-labelledby="pages" className="mt-32 sm:mt-48">
        <h2 id="pages" className={h2}>
          Or start from a finished one
        </h2>
        <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
          {templates.map(({ slug, name, blurb, app }) => (
            <li key={slug}>
              <Link href={app ? `/${app}` : `/templates/${slug}`} className={card}>
                <Image
                  src={`/templates/${slug}.jpg`}
                  alt=""
                  width={1440}
                  height={1080}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="rounded-xl border border-rule transition-colors group-hover:border-foreground/25"
                />
                <span className="mt-5 block text-xl font-medium tracking-tight">{name}</span>
                <span className="mt-1 block leading-7 text-muted">{blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="checks" className="mt-32 sm:mt-48">
        <h2 id="checks" className={h2}>
          Check it before you trust it
        </h2>
        <dl className="mt-10 grid gap-x-8 gap-y-8 border-t border-rule pt-8 md:grid-cols-3">
          {checks.map(({ fact, about }) => (
            <div key={fact}>
              <dt className="text-xl font-medium tracking-tight">{fact}</dt>
              <dd className="mt-1 max-w-xs leading-7 text-muted">{about}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10">
          <Link href="/quality" className={link}>
            How it&apos;s checked, and what hasn&apos;t been tried yet
          </Link>
        </p>
      </section>
    </main>
  );
}
