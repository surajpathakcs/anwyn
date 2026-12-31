import { Fragment, useRef, type ReactElement, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { Linked } from "../internal/linked";
import { LABELS } from "./labels";
import { More } from "./more";
import { structured as listOf } from "./structured";
import type { BreadcrumbsItem, BreadcrumbsProps } from "./types";
import { useFold } from "./use-fold";

const chevron = (
  <svg className="anwyn-crumbs-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M6.25 4.25 10 8l-3.75 3.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The way back up, always on one line. When there's no room, the middle folds into "…", a menu of what it holds. The
 * first crumb and the page you're on always stay.
 */
export function Breadcrumbs({
  items,
  label = "Breadcrumbs",
  separator = chevron,
  as = "a",
  render,
  structured = false,
  base,
  labels,
  theme = "auto",
  className,
  ...rest
}: BreadcrumbsProps): ReactElement {
  const link = render ?? as;
  const id = useDomId("anwyn-crumbs");
  const list = useRef<HTMLOListElement>(null);
  // A number, so that a label can't pass for two.
  const words = items.map((item) => `${item.label.length}:${item.label}${item.icon === undefined ? "" : "+"}`).join();
  const fold = useFold(list, words);
  const folded = Math.min(fold.folded, Math.max(0, items.length - 2));
  const said = { ...LABELS, ...labels };
  const between = (
    <span className="anwyn-crumbs-between" aria-hidden="true">
      {separator}
    </span>
  );

  const inside = (item: BreadcrumbsItem): ReactNode => (
    <>
      {item.icon !== undefined ? (
        <span className="anwyn-crumbs-icon" aria-hidden="true">
          {item.icon}
        </span>
      ) : null}
      <span className="anwyn-crumbs-words">{item.label}</span>
    </>
  );
  const crumb = (item: BreadcrumbsItem, last: boolean): ReactElement => {
    const shared = { className: "anwyn-crumbs-crumb", "aria-current": last ? ("page" as const) : undefined };
    if (item.href !== undefined)
      return (
        <Linked {...shared} with={link} href={item.href} onClick={item.onSelect && (() => item.onSelect?.())}>
          {inside(item)}
        </Linked>
      );
    if (item.onSelect)
      return (
        <button {...shared} type="button" onClick={() => item.onSelect?.()}>
          {inside(item)}
        </button>
      );
    // The page you're on can be given the focus, when what had it is gone.
    return (
      <span {...shared} tabIndex={last ? -1 : undefined}>
        {inside(item)}
      </span>
    );
  };

  const json = structured ? listOf(items, base) : null;
  if (structured && json === null)
    warnOnce("breadcrumbs-base", "Breadcrumbs: `structured` needs `base`, your site's address, such as https://…");

  return (
    <nav {...rest} aria-label={label} className={cx("anwyn-crumbs", className)} data-anwyn-theme={theme}>
      <ol ref={list} role="list" className="anwyn-crumbs-list" onFocus={fold.onFocus} onBlur={fold.onBlur}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          const away = i > 0 && i <= folded;
          return (
            <Fragment key={`${i}:${item.label}`}>
              <li data-anwyn-crumb={last ? "last" : i === 0 ? "first" : ""} inert={away}>
                {crumb(item, last)}
                {last ? null : between}
              </li>
              {i === 0 && items.length > 2 ? (
                <li className="anwyn-crumbs-more" inert={folded === 0}>
                  <More
                    items={items.slice(1, folded + 1)}
                    id={`${id}-menu`}
                    label={said.more(folded)}
                    link={link}
                    theme={theme}
                  />
                  {between}
                </li>
              ) : null}
            </Fragment>
          );
        })}
      </ol>
      {json === null ? null : (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} suppressHydrationWarning />
      )}
    </nav>
  );
}
