import { useMemo, useRef, type ReactElement } from "react";
import { isLang, langOf, scan } from "../internal/scan";
import type { CodeLang } from "../internal/scan/types";
import { srOnly } from "../internal/sr-only";
import { useCopy } from "../internal/use-copy";
import { useEdges } from "../internal/use-edges";
import type { MarkdownLabels } from "./types";
import { useScrolls } from "./use-scrolls";

const ALSO: Record<string, CodeLang> = {
  javascript: "js",
  typescript: "ts",
  react: "tsx",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  shellscript: "bash",
  postgres: "sql",
  postgresql: "sql",
  mysql: "sql",
  sqlite: "sql",
  golang: "go",
  csharp: "java",
  kotlin: "java",
  "c++": "c",
  "c#": "java",
};

/** The language to colour it in, by what was written after the fence. */
export function langFor(written: string): CodeLang {
  const name = written.toLowerCase();
  if (isLang(name)) return name;
  return Object.hasOwn(ALSO, name) ? ALSO[name] : langOf(`.${name}`);
}

export function CodeBlock({ code, lang, says }: { code: string; lang: string; says: MarkdownLabels }): ReactElement {
  const scroller = useRef<HTMLPreElement>(null);
  const words = useRef<HTMLElement>(null);
  const lines = useMemo(() => scan(code, langFor(lang)), [code, lang]);
  const [state, copy] = useCopy(code, words);
  const scrolls = useScrolls(scroller, code);
  useEdges(scroller, lines.length);
  return (
    <div className="anwyn-markdown-block">
      <div className="anwyn-markdown-bar">
        <span>{lang}</span>
        <button type="button" data-anwyn-state={state} disabled={code === ""} onClick={copy}>
          {state === "copied" ? says.copied : says.copy}
        </button>
      </div>
      <pre
        ref={scroller}
        dir="ltr"
        // What scrolls has to be reachable by keyboard.
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? "region" : undefined}
        aria-label={scrolls ? lang || says.code : undefined}
      >
        <code ref={words}>
          {lines.map((line, i) => (
            <span key={i} className="anwyn-markdown-line">
              {line.map((token, n) =>
                token.kind ? (
                  <span key={n} data-kind={token.kind}>
                    {token.text}
                  </span>
                ) : (
                  token.text
                ),
              )}
              {i < lines.length - 1 ? "\n" : null}
            </span>
          ))}
        </code>
      </pre>
      <span role="status" style={srOnly}>
        {state === "copied" ? says.copied : state === "refused" ? says.refused : ""}
      </span>
    </div>
  );
}
