import type { ReactNode } from "react";
import { Code as Block, type CodeLang } from "anwyn/code";
import "anwyn/code.css";

export const h2 = "mt-24 scroll-mt-24 text-2xl font-medium tracking-tight";
export const h3 = "mt-10 text-lg font-medium tracking-tight";
export const p = "mt-4 leading-7 text-foreground/85";

/** What a snippet in the docs is written in, if it doesn't say: most are JSX. */
function langOf(code: string): CodeLang {
  if (/^(npm|npx|pnpm|yarn) /.test(code)) return "bash";
  return /^[.:@#][^{}]*\{/.test(code) ? "css" : "tsx";
}

export function Code({ children, lang }: { children: string; lang?: CodeLang }) {
  const code = children.trim();
  return <Block className="my-6" code={code} lang={lang ?? langOf(code)} />;
}

/** Both ways to get a piece: the package, or its source copied into your project. */
export function Install({ slug }: { slug: string }) {
  return (
    <>
      <Code>npm i anwyn</Code>
      <p className={p}>Or copy its source into your project, to change as you like:</p>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/${slug}.json`}</Code>
    </>
  );
}

export function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}
