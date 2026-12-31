import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Code } from "@/components/doc";
import { templates } from "@/content/templates";

export const metadata: Metadata = {
  title: "Templates",
  description: "Whole pages to start from: a dashboard, sign-up to paid, and portfolios.",
};

const link = "underline decoration-rule underline-offset-4 hover:decoration-current";

export default function TemplatesPage() {
  return (
    <main data-wide className="mx-auto w-full max-w-[88rem] flex-1 px-6 pt-16 pb-32">
      <h1 className="text-4xl font-medium tracking-tight">Templates</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Whole pages, ready to change. The code goes into your project, so everything in it is yours.
      </p>
      <ul className="mt-16 grid gap-x-10 gap-y-20 md:grid-cols-2">
        {templates.map(({ slug, route, name, blurb, app, copies }) => (
          <li key={slug} id={slug} className="min-w-0 scroll-mt-24">
            <Link href={`/templates/${slug}`} aria-label={`Open ${name}`} className="block">
              <Image
                src={`/templates/${slug}.jpg`}
                alt=""
                width={1440}
                height={1080}
                sizes="(min-width: 768px) 540px, 100vw"
                className="aspect-4/3 w-full rounded-xl border border-edge object-cover object-top"
              />
            </Link>
            <h2 className="mt-6 text-xl font-medium tracking-tight">{name}</h2>
            <p className="mt-2 leading-7 text-pretty text-muted">{blurb}</p>
            <p className="mt-3 flex gap-6">
              <Link href={`/templates/${slug}`} className={link}>
                Open it
              </Link>
              {app ? (
                <Link href={`/${app}`} className={link}>
                  Read the guide
                </Link>
              ) : null}
            </p>
            {copies ? (
              <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/template-${route ?? slug}.json`}</Code>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
