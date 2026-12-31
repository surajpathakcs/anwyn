import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { SidebarLabels } from "./labels";

/** One entry of the sidebar. */
export interface SidebarItem {
  /** Tells it apart from all the others. */
  id: string;
  /** What it says. */
  label: string;
  /** Where it goes. Not used when it has `items`. */
  href?: string;
  /** Called when it's chosen. Not used when it has `items`. */
  onSelect?: () => void;
  /** A small drawing before the words. Without one, the folded column shows the first letter. */
  icon?: ReactNode;
  /** A count or a mark at the end of the row. */
  badge?: ReactNode;
  /** Whether it's the page the visitor is on. */
  current?: boolean;
  /** Makes it a folder. Two levels deep at most: items inside these are ignored. */
  items?: readonly SidebarItem[];
}

/** A run of entries, with or without a title. */
export interface SidebarGroup {
  /** A quiet heading above them. */
  title?: string;
  /** The entries, in order. */
  items: readonly SidebarItem[];
}

export interface SidebarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The entries, in groups. */
  groups: readonly SidebarGroup[];
  /** The navigation's name for screen readers. Default "Main". */
  label?: string;
  /** At the top: the app's name or mark. */
  brand?: ReactNode;
  /** What takes its place when folded, at most 40px wide. */
  brandSmall?: ReactNode;
  /** At the foot, such as the account. Put its picture first: the rest is clipped when folded. */
  end?: ReactNode;
  /** Whether the column is folded to its icons. */
  collapsed?: boolean;
  /** Whether it starts folded. Default false. */
  defaultCollapsed?: boolean;
  /** Called when Ctrl or Cmd with B folds or unfolds it. */
  onCollapsedChange?: (folded: boolean) => void;
  /** A localStorage key to keep the folding under. */
  remember?: string;
  /** Whether the drawer is open, on a phone. */
  open?: boolean;
  /** Called when the drawer asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** The component to render links with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** The words it says by itself. */
  labels?: Partial<SidebarLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
