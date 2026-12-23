// Which clicks are a visit to another page of this site. No React.
import type { PageTransitionKind } from "./types";

const KINDS: readonly string[] = ["rise", "bend", "open", "diagonal", "sweep", "cover", "scribble"];
const isKind = (value: string | undefined): value is PageTransitionKind => value !== undefined && KINDS.includes(value);

export interface Visit {
  link: HTMLAnchorElement;
  href: string;
  /** The link's own kind, if it asks for one. */
  kind: PageTransitionKind | undefined;
}

type Click = Pick<MouseEvent, "target" | "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">;

/** The visit a click asks for, or null when it's the browser's business: a new tab, a download, another site, a #hash. */
export function visitFrom(click: Click, here: Location): Visit | null {
  if (click.defaultPrevented || click.button !== 0) return null;
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  const link = click.target instanceof Element ? click.target.closest("a") : null;
  if (!link?.href || link.hasAttribute("download") || (link.target && link.target !== "_self")) return null;
  const { anwynPage } = link.dataset;
  if (anwynPage === "none") return null;
  const url = new URL(link.href, here.href);
  if (url.origin !== here.origin || url.pathname === here.pathname) return null;
  return { link, href: url.pathname + url.search + url.hash, kind: isKind(anwynPage) ? anwynPage : undefined };
}
