import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** The edge a dock sits by. It grows away from that edge, and its names appear on the far side. */
export type DockSide = "bottom" | "left" | "right";

export interface DockItem {
  /** Tells the items apart. */
  id: string;
  /** Its name, shown above it and read by screen readers. */
  label: string;
  /** A square svg or img. It fills its tile, or is drawn smaller in white on a `tint`. */
  icon: ReactNode;
  /** The tile's colour, or any css gradient, behind a one-colour icon that draws in `currentColor`. */
  tint?: string;
  /** Whether a fine line sets it apart from the one before. */
  apart?: boolean;
  /** Where it goes. Giving it makes the item a real link. */
  href?: string;
  /** Called when it's chosen. */
  onSelect?: () => void;
  /** Whether this is where the visitor is now. */
  current?: boolean;
  /** A count on its corner. Nothing shows at 0; over 99 shows "99+". */
  badge?: number;
}

export interface DockProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  items: readonly DockItem[];
  /** The dock's name for screen readers. */
  label: string;
  /** The component to render links with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** How large the icon under the mouse grows: 1 to 3. 1 turns the swell off. Default 1.6. */
  magnify?: number;
  /** How far the swell reaches each way, in icon widths: 1 to 6. Default 2.5. */
  reach?: number;
  /** Which way it grows. It doesn't place itself on the page. Default "bottom". */
  side?: DockSide;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
