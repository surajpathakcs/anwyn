import type { ReactElement, ReactNode } from "react";
import { Drawing } from "@/components/blueprint";
import type { Slug } from "@/content/pieces";

/** The page shell. */
export function DocPage({ children }: { children: ReactNode }): ReactElement {
  return <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">{children}</main>;
}

/** Eyebrow "Component", the name, and the lead paragraph. */
export function DocHeader({ name, children }: { name: string; children: ReactNode }): ReactElement {
  return (
    <>
      <p className="text-sm uppercase tracking-widest text-muted">Component</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">{name}</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">{children}</p>
    </>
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
