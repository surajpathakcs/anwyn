import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface MenuAction {
  type?: undefined;
  id: string;
  label: string;
  icon?: ReactNode;
  /** Shown at the end of the row, such as "Ctrl D". The menu doesn't listen for it. */
  shortcut?: string;
  onSelect?: () => void;
  /** Makes the row a link. */
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Given at all, the row is a checkbox. You keep the value. */
  checked?: boolean;
  /** Makes the row open a submenu. */
  items?: MenuItem[];
}

export type MenuItem = MenuAction | { type: "separator" } | { type: "heading"; label: string };

export interface MenuProps {
  items: MenuItem[];
  /** The one element that opens it. It has to pass on props such as `onClick` to a real element. */
  trigger: ReactElement<HTMLAttributes<HTMLElement>>;
  /** The menu's name for screen readers. */
  label: string;
  /** Which edge of the trigger it lines up with. Default "start". */
  align?: "start" | "end";
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** For the menu and its submenus. */
  className?: string;
}

export interface ContextMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  items: MenuItem[];
  /** The menu's name for screen readers. */
  label: string;
  /** The area that has the menu. */
  children: ReactNode;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
  /** For the menu and its submenus. */
  menuClassName?: string;
}
