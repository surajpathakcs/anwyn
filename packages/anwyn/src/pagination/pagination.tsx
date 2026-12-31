import { useRef, type CSSProperties, type MouseEvent, type ReactElement, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { Linked } from "../internal/linked";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Field } from "./field";
import { LABELS } from "./labels";
import { cells, count, gap } from "./pages";
import type { PaginationProps } from "./types";
import { usePages } from "./use-pages";
import { useRoom } from "./use-room";
import { useSlide } from "./use-slide";

const chevron = (d: string): ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The pages of a long list. The row never changes width, so Next stays under your finger, and one mark glides to the
 * page you're on.
 */
export function Pagination({
  pages: given,
  page,
  defaultPage,
  onPageChange,
  hrefOf,
  as,
  render,
  around = 1,
  compact = "auto",
  label = "Pagination",
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: PaginationProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const pages = count(given);
  const said = { ...LABELS, ...labels };
  const { shown, busy, said: news, go } = usePages({ page, defaultPage, onPageChange }, pages, said);
  const row = cells(shown, pages, around);
  const { follow, onFocus, onBlur } = useSlide(list, row.join(), shown);
  useRoom(root);
  const link = render ?? as;

  const onLink = (event: MouseEvent, to: number): void => {
    // Asked for in a new tab or window: that's the browser's.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (to === shown || (!link && onPageChange)) event.preventDefault();
    go(to);
  };
  /** A page, or a way to one. At the ends it stays where it is and can keep the focus, but does nothing. */
  const press = (to: number, name: string, inside: ReactNode, kind: string, off = false): ReactElement => {
    const shared = {
      className: `anwyn-pages-cell ${kind}`,
      "aria-label": name,
      "aria-disabled": off ? true : undefined,
      "aria-current": kind === "anwyn-pages-page" && to === shown ? ("page" as const) : undefined,
    };
    if (hrefOf)
      return (
        <Linked {...shared} with={link ?? "a"} href={hrefOf(to)} onClick={(event: MouseEvent) => onLink(event, to)}>
          {inside}
        </Linked>
      );
    return (
      <button {...shared} type="button" onClick={() => go(to)}>
        {inside}
      </button>
    );
  };
  const field = { pages, link: link ?? "a", hrefOf, onLink };
  const jump = (to: number): void => {
    if (!hrefOf) go(to);
  };

  return (
    <nav
      {...rest}
      ref={merged}
      aria-label={label}
      aria-busy={busy ? true : undefined}
      className={cx("anwyn-pages", className)}
      style={
        { "--anwyn-pages-count": row.length, "--anwyn-pages-digits": String(pages).length, ...style } as CSSProperties
      }
      data-anwyn-theme={theme}
      data-anwyn-compact={compact === "auto" ? "auto" : compact ? "always" : "never"}
      data-anwyn-long={row.length > 5 ? "" : undefined}
    >
      <div className="anwyn-pages-row">
        {press(
          Math.max(1, shown - 1),
          said.previous,
          chevron("M9.75 4.25 6 8l3.75 3.75"),
          "anwyn-pages-step",
          shown === 1,
        )}
        <div
          ref={list}
          className="anwyn-pages-list"
          style={{ "--anwyn-pages-slot": row.indexOf(shown) } as CSSProperties}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          <span className="anwyn-pages-mark" aria-hidden="true" data-anwyn-busy={busy ? "" : undefined} />
          <ul role="list">
            {row.map((cell, i) => (
              <li key={cell}>
                {typeof cell === "number" ? (
                  press(cell, said.page(cell), cell, "anwyn-pages-page")
                ) : (
                  <Field
                    {...field}
                    className="anwyn-pages-cell anwyn-pages-gap"
                    label={said.jump(...gap(row, i))}
                    onGo={(to) => {
                      if (to !== shown) follow();
                      jump(to);
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="anwyn-pages-short" data-anwyn-busy={busy ? "" : undefined}>
          <Field
            {...field}
            className="anwyn-pages-cell anwyn-pages-now"
            label={said.jump(1, pages)}
            page={shown}
            onGo={(to, el) => {
              // Puts a phone's keyboard away.
              if (window.matchMedia("(pointer: coarse)").matches) el.blur();
              jump(to);
            }}
          />
          <span>{said.of(pages)}</span>
        </div>
        {press(
          Math.min(pages, shown + 1),
          said.next,
          chevron("M6.25 4.25 10 8l-3.75 3.75"),
          "anwyn-pages-step",
          shown === pages,
        )}
        <span role="status" style={srOnly}>
          {news}
        </span>
      </div>
    </nav>
  );
}
