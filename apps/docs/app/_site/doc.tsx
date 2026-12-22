import type { ReactElement, ReactNode } from "react";
import { Drawing } from "./blueprint";
import type { Slug } from "./registry";
import { samples, type SampleFile } from "./samples";

export const h2 = "mt-20 text-2xl font-medium tracking-tight";
export const h3 = "mt-10 text-lg font-medium tracking-tight";
export const p = "mt-4 leading-7 text-foreground/85";

export function Code({ children }: { children: string }) {
  return (
    <pre className="my-6 overflow-x-auto rounded-lg bg-code px-5 py-4 font-mono text-[13px] leading-6">
      <code>{children.trim()}</code>
    </pre>
  );
}

export function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-rule">
            {head.map((h) => (
              <th key={h} className="py-2 pr-6 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-rule align-top">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-6 leading-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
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

/** Props table: Prop, Type, Default, What it does. Names and defaults render in <C>. */
export function PropsTable({ rows }: { rows: { name: string; type: string; default?: string; children: ReactNode }[] }): ReactElement {
  return (
    <Table
      head={["Prop", "Type", "Default", "What it does"]}
      rows={rows.map((r) => [
        <C key="n">{r.name}</C>,
        <C key="t">{r.type}</C>,
        r.default ? <C key="d">{r.default}</C> : <span key="d" className="text-muted">required</span>,
        r.children,
      ])}
    />
  );
}

const isColour = (v: string): boolean => /^(#|rgb|oklch)/.test(v);

function Value({ v }: { v: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {isColour(v) ? (
        <span
          aria-hidden="true"
          style={{ width: 10, height: 10, borderRadius: 2, background: v, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .12)", flex: "none" }}
        />
      ) : null}
      <C>{v}</C>
    </span>
  );
}

/** CSS variables table: Variable, Light, Dark, What it sets. Colour values get a 10px swatch before them. */
export function VarsTable({ rows }: { rows: { name: string; light: string; dark?: string; children: ReactNode }[] }): ReactElement {
  return (
    <Table
      head={["Variable", "Light", "Dark", "What it sets"]}
      rows={rows.map((r) => [
        <C key="n">{r.name}</C>,
        <Value key="l" v={r.light} />,
        r.dark ? <Value key="d" v={r.dark} /> : <span key="d" className="text-muted">same</span>,
        r.children,
      ])}
    />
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

/** One line crediting the photographers of the sample photos shown on a page. */
export function PhotoCredits({ files }: { files: SampleFile[] }): ReactElement {
  const people: { name: string; url: string }[] = [];
  for (const file of files) {
    const s = samples[file];
    if (!people.some((x) => x.name === s.photographer)) people.push({ name: s.photographer, url: s.url });
  }
  return (
    <p className="mt-16 text-sm leading-6 text-muted">
      {people.length > 1 ? "Photos: " : "Photo: "}
      {people.map((x, i) => (
        <span key={x.name}>
          {i > 0 ? (i === people.length - 1 ? " and " : ", ") : null}
          <a href={x.url} className="underline underline-offset-2">
            {x.name}
          </a>
        </span>
      ))}
      {" on Unsplash."}
    </p>
  );
}

/** The page shell. */
export function DocPage({ children }: { children: ReactNode }): ReactElement {
  return <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">{children}</main>;
}
