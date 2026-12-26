import Image from "next/image";
import Link from "next/link";
import { Code } from "@/components/doc";
import { Brand } from "@/components/home/brand";
import { Everything } from "@/components/home/everything";
import { InstallLine } from "@/components/home/install-line";
import { Jobs } from "@/components/home/jobs";
import { States } from "@/components/home/states";
import { facts, kB } from "@/content/facts";

const wide = "mx-auto w-full max-w-[80rem] px-6";
const gap = "mt-36 sm:mt-52";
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

/** What it is, a real product made with it, and the pieces at work. How to use it is on Get started. */
export default function Home() {
  return (
    <main className="w-full flex-1 pb-36">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-6 pt-20 pb-16 text-center sm:pt-28 sm:pb-20">
        <h1 className="text-5xl leading-[1.02] font-medium tracking-[-0.05em] text-balance sm:text-7xl lg:text-[5.25rem]">
          React components for the product you’re building
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-8 text-pretty text-muted">
          Tables, forms, charts and whole screens, with the waiting, the errors and the empty states already done.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/start" className={start}>
            Get started
          </Link>
          <InstallLine />
        </div>
      </div>

      <div className="mx-auto max-w-[92rem] px-3 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[1.75rem] px-3 py-10 sm:rounded-[2.5rem] sm:px-10 sm:py-14 lg:px-20 lg:py-20">
          <Image
            src="/samples/p1018-wide.jpg"
            alt=""
            fill
            preload
            sizes="(min-width: 1472px) 1424px, 100vw"
            className="-z-10 object-cover dark:brightness-[0.6]"
          />
          {/* It doesn't scroll by itself, so the wheel always moves this page. */}
          <iframe
            src="/templates/admin"
            title="A dashboard made with Anwyn"
            data-brand=""
            scrolling="no"
            className="block h-[44rem] w-full rounded-xl bg-background shadow-[0_30px_80px_-20px_rgb(0_0_0/0.5)] sm:h-[52rem] sm:rounded-2xl"
          />
        </div>
        <p className="mt-5 px-3 text-center text-muted">
          This is running, so press things.{" "}
          <Link href="/dashboard" className={`text-foreground ${link}`}>
            Add it to your project
          </Link>{" "}
          with one command, or{" "}
          <a href="/templates/admin" target="_blank" rel="noreferrer" className={`text-foreground ${link}`}>
            open it on its own page
          </a>
          .
        </p>
      </div>

      <section aria-labelledby="brand" className={`${wide} ${gap}`}>
        <h2 id="brand" className={h2}>
          Make it yours
        </h2>
        <p className={`${lead} mb-12`}>Move the colour or the corners, and everything on this page follows.</p>
        <Brand />
      </section>

      <section aria-labelledby="states" className={`${wide} ${gap}`}>
        <h2 id="states" className={h2}>
          The parts that take the time are done
        </h2>
        <p className={`${lead} mb-12`}>
          A table is easy until the server is slow, down, or has nothing to say. Press Failed, and see what this one
          does.
        </p>
        <States />
      </section>

      <section aria-labelledby="jobs" className={`${wide} ${gap}`}>
        <h2 id="jobs" className={`${h2} mb-14 sm:mb-20`}>
          What do you need to do?
        </h2>
        <Jobs />
      </section>

      <section aria-labelledby="code" className={`${wide} ${gap}`}>
        <h2 id="code" className={h2}>
          Install it, or own it
        </h2>
        <div className="mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-xl font-medium tracking-tight">From npm</h3>
            <p className="mt-2 leading-7 text-muted">Fixes reach you with an update.</p>
            <Code>{`import { DataTable } from "anwyn/data-table";
import "anwyn/data-table.css";

<DataTable
  caption="Invoices"
  columns={columns}
  load={getInvoices}
  keyOf={(row) => row.id}
  search
/>`}</Code>
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-medium tracking-tight">Into your project, with shadcn</h3>
            <p className="mt-2 leading-7 text-muted">The source is yours to change.</p>
            <Code>npx shadcn@latest add https://anwyn.surajpathak.com/r/data-table.json</Code>
            <p className="leading-7 text-muted">
              Either way there&apos;s no provider and nothing to set up. Your data stays yours: a component takes rows,
              or a function that gets them, and doesn&apos;t mind what is behind it.{" "}
              <Link href="/connect" className={`text-foreground ${link}`}>
                How to connect it
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="all" className={`${wide} ${gap}`}>
        <h2 id="all" className={h2}>
          Everything there is
        </h2>
        <Everything />
      </section>

      <section aria-labelledby="checks" className={`${wide} ${gap}`}>
        <h2 id="checks" className={h2}>
          Check it before you trust it
        </h2>
        <dl className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-3">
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

      <div className={`${wide} ${gap} flex flex-col items-center text-center`}>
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
    </main>
  );
}
