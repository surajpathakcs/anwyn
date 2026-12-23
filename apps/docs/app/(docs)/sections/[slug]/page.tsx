import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code, h2, p } from "@/components/doc";
import { SectionPreview } from "@/components/sections/preview";
import { sections } from "@/content/sections";

export const generateStaticParams = () => sections.map(({ slug }) => ({ slug }));

const find = (slug: string) => sections.find((section) => section.slug === slug);

export async function generateMetadata({ params }: PageProps<"/sections/[slug]">): Promise<Metadata> {
  const section = find((await params).slug);
  return { title: section?.name, description: section?.blurb };
}

export default async function SectionPage({ params }: PageProps<"/sections/[slug]">) {
  const section = find((await params).slug);
  if (!section) notFound();
  const { slug, name, blurb } = section;
  // What the command gives, so that the code here is the code you get.
  const item = JSON.parse(readFileSync(join(process.cwd(), "public/r", `section-${slug}.json`), "utf8")) as {
    files: { path: string; content: string }[];
  };
  const [file] = item.files;

  return (
    <main data-wide className="mx-auto w-full max-w-6xl flex-1 px-6 pt-16 pb-32">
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
          It arrives as one file, along with any pieces it uses. Change the words at the top of it, and the photographs
          for your own. It needs Tailwind, and takes its colours from your shadcn theme.
        </p>
        <h2 className={h2}>The code</h2>
        <Code>{file.content}</Code>
      </div>
    </main>
  );
}
