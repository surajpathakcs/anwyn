import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { TreeLabels } from "./labels";

/** A file or a folder. */
export interface TreeItem {
  /** Tells it apart from all the others. */
  id: string;
  /** What it says. A file's extension picks its icon. */
  name: string;
  /** Makes it a folder, even when empty. */
  items?: readonly TreeItem[];
  /** A drawing in place of the folder or sheet. */
  icon?: ReactNode;
  /** Something quiet at the end of the row, such as "new" or "4 KB". */
  note?: ReactNode;
  /** Makes a file a link. */
  href?: string;
  /** Can be reached, but not chosen, opened or moved. */
  disabled?: boolean;
}

/** One move: what, out of where, into where. */
export interface TreeMove {
  /** The id of what moved. */
  item: string;
  /** The folder it was in, null for the top. */
  from: string | null;
  /** The folder it is in now, null for the top. */
  to: string | null;
  /** Its place there, from 0. */
  index: number;
}

export interface TreeProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onSelect" | "onLoad"> {
  /** The top level, in order. */
  items: readonly TreeItem[];
  /** The tree's name for screen readers. */
  label: string;
  /** The ids of the open folders. */
  open?: readonly string[];
  /** The folders open at the start, or "all". Default none. */
  defaultOpen?: readonly string[] | "all";
  /** Called when a folder opens or closes. */
  onOpenChange?: (open: string[]) => void;
  /** The id of the chosen item. */
  selected?: string | null;
  /** The item chosen at the start. Default none. */
  defaultSelected?: string | null;
  /** Called when an item is chosen. */
  onSelect?: (item: TreeItem) => void;
  /** Makes it draggable. Leave `items` as they were and it goes home. */
  onMove?: (items: TreeItem[], move: TreeMove) => void;
  /** Called the first time a folder with `items: []` opens. Give it its items before the promise settles. */
  onLoad?: (item: TreeItem) => Promise<void>;
  /** The component to render links with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** The words it says by itself. */
  labels?: Partial<TreeLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
