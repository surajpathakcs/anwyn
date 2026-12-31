import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface BreadcrumbsItem {
  /** What the crumb says. */
  label: string;
  /** Where it goes. Without `href` or `onSelect` it's only words. */
  href?: string;
  /** A small picture before the words. Hidden from screen readers. */
  icon?: ReactNode;
  /** Called when it's pressed. With `href` as well, the link is still followed. */
  onSelect?: () => void;
}

/** The words the breadcrumbs say by themselves. */
export interface BreadcrumbsLabels {
  /** The name of "…" and of its menu. Default "3 more pages". */
  more: (count: number) => string;
}

export interface BreadcrumbsProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  /** The way here, from the top. The last is the page you're on. */
  items: readonly BreadcrumbsItem[];
  /** The navigation's name for screen readers. Default "Breadcrumbs". */
  label?: string;
  /** What stands between two crumbs. Default a small chevron, which turns round from right to left. */
  separator?: ReactNode;
  /** The component to render links with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** Adds the path for search engines, as BreadcrumbList JSON-LD. Default false. */
  structured?: boolean;
  /** Your site's address, such as "https://ashgrove.example", which makes the links in `structured` whole. */
  base?: string;
  /** Your own words. Each one you leave out keeps its default. */
  labels?: Partial<BreadcrumbsLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
