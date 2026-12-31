import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** One entry of the bar. */
export interface NavbarItem {
  /** Tells it apart from the others. */
  id: string;
  /** What it says. */
  label: ReactNode;
  /** Where it goes. Not used when it has a `panel`. */
  href?: string;
  /** Whether it's the page or section the visitor is on. */
  current?: boolean;
  /** What opens beneath the bar. It turns the entry into a button. */
  panel?: ReactNode;
}

/** Names of the phone menu's button. */
export interface NavbarLabels {
  /** While the menu is closed, such as "Open menu". */
  open: string;
  /** While it's open, such as "Close menu". */
  close: string;
}

export interface NavbarProps extends Omit<ComponentPropsWithRef<"header">, "children"> {
  /** The site's name or mark, at the start. Usually a link home. */
  brand: ReactNode;
  items: readonly NavbarItem[];
  /** What sits at the end, such as a button. It stays in the bar on a phone too. */
  end?: ReactNode;
  /** The navigation's name for screen readers. Default "Main". */
  label?: string;
  /** The component to render links with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** Whether it stays at the top while the page scrolls. Default true. */
  sticky?: boolean;
  /** Whether it slides away while going down the page, and back going up. Default false. */
  hideOnScroll?: boolean;
  labels: NavbarLabels;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
