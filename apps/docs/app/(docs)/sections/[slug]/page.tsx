import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code as CodeFiles } from "anwyn/code";
import { C, Code, h2, p } from "@/components/doc";
import { SectionPreview } from "@/components/sections/preview";
import { waysOf } from "@/content/connect";
import { emailSettings, routes, sections } from "@/content/sections";
import { componentOf } from "@/content/sites";

export const generateStaticParams = () => sections.map(({ slug }) => ({ slug }));

const find = (slug: string) => sections.find((section) => section.slug === slug);

export async function generateMetadata({ params }: PageProps<"/sections/[slug]">): Promise<Metadata> {
  const section = find((await params).slug);
  return { title: section && `${section.name} section for React`, description: section?.blurb };
}

export default async function SectionPage({ params }: PageProps<"/sections/[slug]">) {
  const section = find((await params).slug);
  if (!section) notFound();
  const { slug, name, blurb, connect, goes } = section;
  const route = routes.find((each) => each.for === slug);
  // What the command gives, so that the code here is the code you get.
  const item = JSON.parse(readFileSync(join(process.cwd(), "public/r", `section-${slug}.json`), "utf8")) as {
    files: { path: string; content: string }[];
  };
  // Some sections are only markup, and install nothing.
  const usesAnwyn = item.files.some(({ content }) => content.includes('from "anwyn/'));
  const stay = item.files.some(({ path }) => path.endsWith("/stay.ts"));
  // The working parts have an example, the very one that runs above. The others need no more than their tag.
  const example = join(process.cwd(), "sections/examples", `${slug}.tsx`);
  const usage = existsSync(example)
    ? readFileSync(example, "utf8").replaceAll('"@/sections/', '"@/components/sections/').trim()
    : `import { ${componentOf(slug)} } from "@/components/sections/${slug}";\n\nexport default function Page() {\n  return <${componentOf(slug)} />;\n}`;
  return (
    <main data-wide className="mx-auto w-full max-w-[88rem] flex-1 px-6 pt-16 pb-32">
      <Link href="/sections" className="text-sm text-muted transition-colors hover:text-foreground">
        All sections
      </Link>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">{name}</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">{blurb}</p>
      <SectionPreview slug={slug} name={name} />
      <div className="mx-auto max-w-[52rem]">
        <h2 className={h2}>Put it in your project</h2>
        <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/section-${slug}.json`}</Code>
        <p className={p}>
          You get {item.files.length === 1 ? "one file" : `${item.files.length} files`}, in <C>components/sections</C>,
          and all of it is yours to change. The words are{" "}
          {stay ? (
            <>
              in <C>stay.ts</C>
            </>
          ) : (
            "at the top"
          )}
          .{" "}
          {usesAnwyn ? (
            <>
              The components it uses come from <C>anwyn</C> on npm, which the command installs, along with its
              styles.{" "}
            </>
          ) : null}
          It needs Tailwind, and takes its colours from your shadcn theme.
        </p>
        {usesAnwyn ? (
          <p className={p}>
            If your site is always light, or has no dark switch yet, put <C>{`class="light"`}</C> on your <C>html</C>.
          </p>
        ) : null}
        {connect && !goes ? null : (
          <>
            <h2 className={h2}>Use it</h2>
            <p className={p}>{goes ?? "On any page:"}</p>
            <Code>{usage}</Code>
          </>
        )}
        {route ? (
          <>
            <h2 className={h2}>{route.name}</h2>
            <p className={p}>
              For Next.js, this adds the route it calls, <C>{route.path}</C>. Write what it should know at the top of
              that file, and leave out <C>ask</C>.
            </p>
            <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-${route.slug}.json`}</Code>
            <p className={p}>It needs a key, on your computer and wherever you host the site.</p>
            <Code lang="bash">{route.env.map((setting) => `${setting}=`).join("\n")}</Code>
            <p className={p}>
              Every answer costs a little and the address is public, so limit how often one visitor can call it before
              you launch. Any other model will do too: <C>ask</C> takes a function that yields text.
            </p>
          </>
        ) : null}
        {connect ? (
          <>
            <h2 className={h2}>Connect it</h2>
            <p className={p}>
              Give <C>{connect.prop}</C> a function and it&apos;s yours: call your own API, or send yourself an email.{" "}
              <Link
                href="/connect"
                className="underline decoration-rule underline-offset-4 transition-colors hover:decoration-current"
              >
                How it works with any backend
              </Link>
            </p>
            <CodeFiles className="my-6" files={waysOf(section)} />
            <p className={p}>The email comes from a connector of its own, for Next.js:</p>
            <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-${connect.connector}.json`}</Code>
            <p className={p}>It needs these settings, on your computer and wherever you host the site.</p>
            <Code lang="bash">{emailSettings.map((setting) => `${setting}=`).join("\n")}</Code>
          </>
        ) : null}
        <h2 className={h2}>The code</h2>
        {item.files.map(({ path, content }) => (
          <Fragment key={path}>
            {item.files.length > 1 ? <p className={p}>{path}</p> : null}
            <Code>{content}</Code>
          </Fragment>
        ))}
      </div>
    </main>
  );
}
