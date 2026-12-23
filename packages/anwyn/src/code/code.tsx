import { useMemo, useRef, useState, type ClipboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useEdges } from "../internal/use-edges";
import { Copy, Files } from "./bar";
import { parseFocus } from "./ranges";
import { langOf, scan, toLines } from "./scan";
import type { CodeFile, CodeLabels, CodeLang, CodeProps } from "./types";
import { useCopy } from "./use-copy";
import { useLines } from "./use-lines";
import { useMoves } from "./use-moves";
import { useScrolls } from "./use-scrolls";

const ENGLISH: CodeLabels = {
  copy: "Copy",
  copied: "Copied",
  refused: "Selected: press Ctrl or Cmd and C",
  more: (lines) => `Show all ${lines} lines`,
  less: "Show less",
  code: "Code",
};
const LANGS: ReadonlySet<string> = new Set<CodeLang>([
  "tsx",
  "ts",
  "jsx",
  "js",
  "css",
  "html",
  "json",
  "bash",
  "diff",
  "text",
]);

/** The language to colour a file in. */
function langFor({ lang, name }: Partial<CodeFile>): CodeLang {
  if (lang === undefined) return langOf(name);
  if (LANGS.has(lang)) return lang;
  warnOnce(`code-lang-${lang}`, `Code doesn't know the language "${lang}". Pass \`tokens\` to colour it.`);
  return "text";
}

const changeOf = (line: string): "added" | "removed" | undefined => {
  if (/^(\+\+\+|---)/.test(line)) return undefined;
  return line.startsWith("+") ? "added" : line.startsWith("-") ? "removed" : undefined;
};

/** Copies exactly the text that was selected: browsers add lines of their own between blocks. */
function copySelection(event: ClipboardEvent<HTMLElement>): void {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (!event.currentTarget.contains(range.commonAncestorContainer)) return;
  event.preventDefault();
  event.clipboardData.setData("text/plain", range.cloneContents().textContent);
}

/**
 * A block of code. When its text changes, the lines that stayed glide to their new places, and the new ones arrive in
 * the gaps.
 */
export function Code({
  code = "",
  lang,
  name,
  files,
  file,
  defaultFile,
  onFileChange,
  focus,
  numbers = false,
  lines: fold,
  wrap = false,
  tokens,
  labels,
  theme = "auto",
  className,
  ...rest
}: CodeProps): ReactElement {
  const id = useDomId("anwyn-code");
  const says = { ...ENGLISH, ...labels };
  const scroller = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  /** Where the fold's button was when it was pressed to close. */
  const pressedAt = useRef<number | null>(null);

  const indexOf = (wanted: string | undefined): number =>
    Math.max(0, files?.findIndex((each) => each.name === wanted) ?? 0);
  const [own, setOwn] = useState(() => indexOf(defaultFile));
  const [unfolded, setUnfolded] = useState(false);
  const at = file === undefined ? Math.min(own, Math.max(0, (files?.length ?? 0) - 1)) : indexOf(file);
  const open: CodeFile = files?.[at] ?? { name: name ?? "", code, lang, tokens };
  const language = langFor(open);

  const source = useMemo(
    () =>
      open.tokens && !open.code
        ? open.tokens.map((line) => line.map((token) => token.text).join("")).join("\n")
        : toLines(open.code).join("\n"),
    [open.code, open.tokens],
  );
  const coloured = useMemo(() => open.tokens ?? scan(source, language), [open.tokens, source, language]);
  const plain = source.split("\n");
  const inFocus = parseFocus(focus);
  const folds = fold !== undefined && plain.length > fold;
  const folded = folds && !unfolded;

  const lines = useLines(source, at);
  const [copied, copy] = useCopy(source, text);
  const scrolls = useScrolls(scroller);
  useEdges(scroller, plain.length);
  useMoves(scroller, ghosts, lines, folded);

  // Closed from below, the button stays under the pointer: the page goes up by what was folded away.
  useIsoLayoutEffect(() => {
    if (pressedAt.current === null || !more.current) return;
    window.scrollBy({ top: more.current.getBoundingClientRect().top - pressedAt.current, behavior: "instant" });
    pressedAt.current = null;
  }, [unfolded]);

  const openFile = (index: number): void => {
    if (index === at || !files) return;
    setOwn(index);
    setUnfolded(false);
    onFileChange?.(files[index].name);
  };
  const toggle = (): void => {
    if (unfolded) pressedAt.current = more.current?.getBoundingClientRect().top ?? null;
    setUnfolded(!unfolded);
  };

  const button = <Copy state={copied} labels={says} disabled={source === ""} onCopy={copy} />;
  const named = open.name || says.code;
  return (
    <figure
      aria-label={files || !name ? says.code : undefined}
      {...rest}
      className={cx("anwyn-code", className)}
      data-anwyn-theme={theme}
      data-anwyn-focus={inFocus ? "" : undefined}
      data-anwyn-numbers={numbers || undefined}
      data-anwyn-wrap={wrap || undefined}
    >
      {files ? (
        <div className="anwyn-code-bar">
          <Files files={files} open={at} id={id} label={says.code} onOpen={openFile} />
          {button}
        </div>
      ) : name ? (
        <div className="anwyn-code-bar">
          <figcaption>{name}</figcaption>
          {button}
        </div>
      ) : (
        button
      )}
      <div
        ref={scroller}
        className="anwyn-code-scroll"
        id={`${id}-panel`}
        dir="ltr"
        role={files ? "tabpanel" : scrolls ? "region" : undefined}
        aria-labelledby={files ? `${id}-file-${at}` : undefined}
        aria-label={!files && scrolls ? named : undefined}
        // What scrolls has to be reachable by keyboard.
        tabIndex={scrolls ? 0 : undefined}
        onCopy={copySelection}
      >
        <pre>
          <code ref={text}>
            {plain.map((line, i) => (
              <span
                key={lines.ids[i]}
                className="anwyn-code-line"
                data-anwyn-line={lines.ids[i]}
                data-quiet={inFocus && !inFocus(i + 1) ? "" : undefined}
                data-change={language === "diff" ? changeOf(line) : undefined}
                hidden={folded && i >= fold}
              >
                {(coloured[i] ?? []).map((token, n) =>
                  token.kind ? (
                    <span key={n} data-kind={token.kind}>
                      {token.text}
                    </span>
                  ) : (
                    token.text
                  ),
                )}
                {i < plain.length - 1 || line === "" ? "\n" : null}
              </span>
            ))}
          </code>
        </pre>
        <div ref={ghosts} className="anwyn-code-ghosts" aria-hidden="true" />
      </div>
      {folds ? (
        <button
          ref={more}
          type="button"
          className="anwyn-code-more"
          aria-expanded={unfolded}
          aria-controls={`${id}-panel`}
          onClick={toggle}
        >
          {unfolded ? says.less : says.more(plain.length)}
        </button>
      ) : null}
      <span role="status" style={srOnly}>
        {copied === "copied" ? says.copied : copied === "refused" ? says.refused : ""}
      </span>
    </figure>
  );
}
