import type { ReactNode } from "react";
import { Code as Block, type CodeLang } from "anwyn/code";
import "anwyn/code.css";
import type { Slug } from "@/content/pieces";
import { extras } from "@/content/styles";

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

/** How to get a piece. The everyday ones share one stylesheet, and the others bring their own. */
export function Install({ slug }: { slug: Slug }) {
  return (
    <>
      <Code>npm i anwyn</Code>
      {extras.includes(slug) ? (
        <p className={p}>
          It has a stylesheet of its own, which you import beside it, as below. That way, sites that don&apos;t use it
          don&apos;t carry it.
        </p>
      ) : (
        <>
          <p className={p}>Then add the styles once, at the top of your global stylesheet:</p>
          <Code lang="css">{`@import "anwyn/styles.css";`}</Code>
        </>
      )}
    </>
  );
}

export function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}
