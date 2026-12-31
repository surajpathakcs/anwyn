import type { ComponentPropsWithRef, ElementType, ReactElement } from "react";
import type { Theme } from "../internal/media";

/** The words the pagination says or shows by itself. */
export interface PaginationLabels {
  /** The button that goes back. Default "Previous page". */
  previous: string;
  /** The button that goes on. Default "Next page". */
  next: string;
  /** A page's name for screen readers. Default "Page 3". */
  page: (page: number) => string;
  /** The name of a field to type a page in, and the pages it stands for. Default "Go to a page, 6 to 39". */
  jump: (from: number, to: number) => string;
  /** Beside the page when there's little room. Default "of 40". */
  of: (pages: number) => string;
  /** Said when the page changes. Default "Page 3 of 40". */
  now: (page: number, pages: number) => string;
  /** Said when a page fails. Default "Page 3 didn't load". */
  failed: (page: number) => string;
}

export interface PaginationProps extends Omit<ComponentPropsWithRef<"nav">, "children" | "onChange"> {
  /** How many pages there are. */
  pages: number;
  /** The page shown, from 1, if you keep track of it yourself. */
  page?: number;
  /** The page to start with. Default 1. */
  defaultPage?: number;
  /**
   * Called with the page that's asked for. Give back a promise and a quiet ring turns on the page until it settles; if
   * it fails, the mark goes back to where it was.
   */
  onPageChange?: ((page: number) => void) | ((page: number) => Promise<unknown>);
  /** Makes every page a real link to this address. */
  hrefOf?: (page: number) => string;
  /**
   * The component to render links with, such as Next.js's `Link`. Default "a". Without it, a plain press on a link calls
   * `onPageChange`, if there is one, instead of leaving the page.
   */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** How many pages show on each side of the current one. Default 1. */
  around?: number;
  /** "3 of 40" in place of the numbers: always, never, or "auto", when they don't fit. Default "auto". */
  compact?: "auto" | boolean;
  /** The navigation's name for screen readers. Default "Pagination". */
  label?: string;
  /** Your own words. Each one you leave out keeps its default. */
  labels?: Partial<PaginationLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
