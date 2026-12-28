import Image from "next/image";
import Link from "next/link";
import { Code } from "@/components/doc";
import { Brand } from "@/components/home/brand";
import { Everything } from "@/components/home/everything";
import { InstallLine } from "@/components/home/install-line";
import { Journey } from "@/components/home/journey";
import { Trouble } from "@/components/home/trouble";
import { Wall } from "@/components/home/wall";
import { facts, kB } from "@/content/facts";
import { pieces } from "@/content/pieces";
import { templates } from "@/content/templates";

const wide = "mx-auto w-full max-w-[88rem] px-6";
const gap = "mt-28 sm:mt-48";
const h2 = "max-w-2xl text-4xl leading-[1.06] font-medium tracking-[-0.04em] text-balance sm:text-[3.25rem]";
const lead = "mt-5 max-w-xl text-lg leading-8 text-pretty text-muted";
const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";
const start =
  "flex min-h-12 items-center rounded-(--anwyn-radius,100vmax) bg-(--anwyn-brand,var(--foreground)) px-7 font-medium text-(--anwyn-brand-ink,var(--background)) transition-opacity hover:opacity-85";

const checks = [
  { fact: "No dependencies", about: "It needs React 19 or later, and brings no other package with it." },
  { fact: `${kB(facts.middle)} or less`, about: "The size of half the components. Only what you import is sent." },
  {
    fact: `${facts.allTests.toLocaleString("en-GB")} tests`,
    about: "Written for the components, and counted from the code.",
  },
];

/** The flow has a part of the page to itself. */
const others = templates.filter(({ slug }) => ["admin", "introduction", "visitors"].includes(slug));

const api = `// account/api.ts
export const api: AccountApi = {
  async sendCode({ email }) {
    await auth.emailCode(email);
    return { ok: true, data: { again: 30 } };
  },
  async changePlan({ plan, every }) {
    const { url } = await payments.checkout(plan, every);
    return { ok: true, data: { to: url } };
  },
  // …the rest are the same shape
};`;

/** What it saves you, running, and then the pieces it's made of. How to use them is on Get started. */
export default function Home() {
  return (
    <main className="w-full flex-1">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-20 sm:pb-14">
        <h1 className="text-5xl leading-[1.02] font-medium tracking-[-0.05em] text-balance sm:text-7xl lg:text-[5.25rem]">
          React components for real products
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-balance text-muted">
          {pieces.length} free components, from a button to a data table to AI chat, and whole screens made with them.
          Loading, errors and empty states are already handled.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/components" className={start}>
            Browse components
          </Link>
          <InstallLine />
        </div>
        <p className="mt-6 text-sm text-muted">Free under MIT. React 19, TypeScript, no other packages.</p>
      </div>

      <div className="mx-auto w-full max-w-[88rem] px-3 sm:px-6">
        <Wall />
        <p className="mt-6 text-center text-muted">All of these are running, so press things.</p>
      </div>

      <section aria-labelledby="flow" data-theme="dark" className="stage mt-24 py-24 sm:mt-36 sm:py-36">
        <div className={wide}>
          <h2 id="flow" className={h2}>
            Or take whole screens
          </h2>
          <p className={`${lead} mb-12`}>
            Every product needs sign-up, a team page and billing. These are made from the same components, and the code
            goes into your project.
          </p>
        </div>
        <div className={wide}>
          <Journey />
          <p className="mt-6">
            <Link href="/account" className={link}>
              Add it to your project
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="trouble" className={`${wide} ${gap}`}>
        <h2 id="trouble" className={h2}>
          They’re built for the bad days too
        </h2>
        <p className={`${lead} mb-12`}>
          The happy path is the easy half. Choose something that goes wrong, and see what your customer sees.
        </p>
        <Trouble />
      </section>

      <section aria-labelledby="backend" className={`${wide} ${gap}`}>
        <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 id="backend" className={h2}>
              It works with your backend
            </h2>
            <p className={lead}>
              The screens call one file, and you say what each call does. Any login, any payments, any database.
            </p>
            <p className="mt-5 max-w-xl text-lg leading-8 text-pretty text-muted">
              Haven’t got one? Ours runs on Better Auth and Stripe, in your own project.{" "}
              <Link href="/account" className={`text-foreground ${link}`}>
                How to add it
              </Link>
            </p>
          </div>
          <div data-theme="dark" className="stage min-w-0 rounded-3xl px-2 py-1 sm:px-4">
            <Code>{api}</Code>
          </div>
        </div>
      </section>

      <section aria-labelledby="brand" className={`${wide} ${gap}`}>
        <h2 id="brand" className={h2}>
          Make it yours
        </h2>
        <p className={`${lead} mb-12`}>
          Move the colour or the corners, and everything on this page follows, the running screens too.
        </p>
        <Brand />
      </section>

      <section aria-labelledby="templates" className={`${wide} ${gap}`}>
        <h2 id="templates" className={h2}>
          Start from a whole page
        </h2>
        <ul className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-3">
          {others.map(({ slug, name, blurb }) => (
            <li key={slug} className="min-w-0">
              <Link href={`/templates/${slug}`} className="group block">
                <div className="overflow-hidden rounded-2xl bg-code px-5 pt-5 transition-[filter] duration-300 group-hover:brightness-[0.97]">
                  <Image
                    src={`/templates/${slug}.jpg`}
                    alt=""
                    width={1440}
                    height={1080}
                    sizes="(min-width: 768px) 360px, 90vw"
                    className="aspect-4/3 w-full rounded-t-lg object-cover object-top"
                  />
                </div>
                <h3 className="mt-5 text-xl font-medium tracking-tight decoration-rule underline-offset-4 group-hover:underline">
                  {name}
                </h3>
                <p className="mt-2 leading-7 text-pretty text-muted">{blurb}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-10">
          <Link href="/templates" className={link}>
            All templates
          </Link>
        </p>
      </section>

      <section aria-labelledby="all" className={`${wide} ${gap}`}>
        <h2 id="all" className={h2}>
          All {pieces.length} components
        </h2>
        <Everything />
      </section>

      <section aria-labelledby="checks" className={`${wide} ${gap}`}>
        <h2 id="checks" className={h2}>
          Check it before you trust it
        </h2>
        <dl className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-3">
          {checks.map(({ fact, about }) => (
            <div key={fact}>
              <dt className="text-3xl font-medium tracking-[-0.03em]">{fact}</dt>
              <dd className="mt-3 max-w-xs leading-7 text-muted">{about}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-12">
          <Link href="/quality" className={link}>
            How it&apos;s checked, and what hasn&apos;t been tried yet
          </Link>
        </p>
      </section>

      <div data-theme="dark" className="stage mt-28 sm:mt-48">
        <div className={`${wide} flex flex-col items-center py-32 text-center sm:py-48`}>
          <p className="text-5xl leading-[1.02] font-medium tracking-[-0.05em] text-balance sm:text-7xl">
            Start with one piece
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/start" className={start}>
              Get started
            </Link>
            <InstallLine />
          </div>
        </div>
      </div>
    </main>
  );
}
