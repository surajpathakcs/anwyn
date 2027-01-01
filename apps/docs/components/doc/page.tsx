import Link from "next/link";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { Copy } from "anwyn/copy";
import "anwyn/copy.css";
import { Drawing } from "@/components/blueprint";
import { FactsForSearch } from "@/components/facts-for-search";
import { Outline } from "@/components/shell";
import { facts, factsOf, kB } from "@/content/facts";
import { groupOf, neighboursOf, pieceOf } from "@/content/groups";
import { pieces, type Slug } from "@/content/pieces";
import { SITE } from "@/content/seo";
import { CopyPage } from "./copy-page";
import { withHeadings } from "./headings";

/** A piece by the name its page is headed with. */
function pieceNamed(name: string): (typeof pieces)[number] {
  const piece = pieces.find((each) => each.name === name);
  if (!piece) throw new Error(`No piece is named "${name}" in content/pieces.ts`);
  return piece;
}

/** The page shell: the page, what is on it, and for a piece the ones before and after. */
export function DocPage({ children }: { children: ReactNode }): ReactElement {
  const { content, headings } = withHeadings(children);
  const header = Children.toArray(children).find((child) => isValidElement(child) && child.type === DocHeader);
  const name = isValidElement<{ name: string }>(header) ? header.props.name : undefined;
  return (
    <div className="mx-auto grid w-full max-w-[52rem] flex-1 xl:mx-0 xl:max-w-none xl:grid-cols-[minmax(0,52rem)_11rem] xl:justify-center xl:gap-6">
      <main className="min-w-0 px-6 pt-12 pb-24">
        {content}
        {name ? <Neighbours slug={pieceNamed(name).slug} /> : null}
      </main>
      <div className="max-xl:hidden">
        <div className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto pt-14 pb-8">
          <Outline headings={headings} />
        </div>
      </div>
    </div>
  );
}

/** The group, the name, the lead paragraph, and what was measured. */
export function DocHeader({ name, children }: { name: string; children: ReactNode }): ReactElement {
  const { slug } = pieceNamed(name);
  const group = groupOf(slug);
  const { size, tests } = factsOf(slug);
  return (
    <>
      <FactsForSearch
        facts={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Components", item: `${SITE}/components` },
            { "@type": "ListItem", position: 2, name, item: `${SITE}/${slug}` },
          ],
        }}
      />
      <p className="text-sm text-muted">
        <Link href={`/components#${group.slug}`} className="transition-colors hover:text-foreground">
          {group.name}
        </Link>
      </p>
      <h1 className="mt-2 text-4xl font-medium tracking-tight">{name}</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">{children}</p>
      <dl className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 text-sm">
        <Fact name="Size">
          <Link href="/quality#size" className="underline decoration-rule underline-offset-4 hover:decoration-current">
            {kB(size)}
          </Link>
        </Fact>
        <Fact name="Needs">{facts.dependencies === 0 ? "React, nothing else" : "React and others"}</Fact>
        <Fact name="Tests">
          <Link
            href="/quality#the-tests"
            className="underline decoration-rule underline-offset-4 hover:decoration-current"
          >
            {tests}
          </Link>
        </Fact>
        <div className="sm:ml-auto">
          <dt className="sr-only">Copy</dt>
          <dd className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <CopyPage slug={slug} />
            <Copy className="text-xs" value={`anwyn/${slug}`} showValue labels={{ copy: "Copy the import path" }} />
          </dd>
        </div>
      </dl>
    </>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="text-muted">{name}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

function Neighbours({ slug }: { slug: Slug }) {
  const { before, after } = neighboursOf(slug);
  const link = "group block rounded-lg py-2";
  const name = "mt-1 block font-medium underline decoration-transparent underline-offset-4 group-hover:decoration-rule";
  return (
    <nav aria-label="Next and previous" className="mt-24 grid grid-cols-2 gap-6 border-t border-rule pt-6 text-sm">
      {before ? (
        <Link href={`/${before}`} className={link}>
          <span className="text-muted">Before</span>
          <span className={name}>{pieceOf(before).name}</span>
        </Link>
      ) : (
        <span />
      )}
      {after ? (
        <Link href={`/${after}`} className={`${link} text-right`}>
          <span className="text-muted">Next</span>
          <span className={name}>{pieceOf(after).name}</span>
        </Link>
      ) : null}
    </nav>
  );
}

/** The piece's blueprint drawing, large, with a caption. */
export function Blueprint({ slug, children }: { slug: Slug; children: ReactNode }): ReactElement {
  return (
    <figure className="mt-12">
      <div className="blueprint-frame blueprint-frame-page">
        <Drawing slug={slug} />
      </div>
      <figcaption className="mt-3 max-w-xl text-sm leading-6 text-muted">{children}</figcaption>
    </figure>
  );
}
