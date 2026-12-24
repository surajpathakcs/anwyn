// Questions about the entries. Pure: no DOM.
import type { SidebarGroup, SidebarItem } from "./types";

export const isFolder = (item: SidebarItem): boolean => (item.items?.length ?? 0) > 0;

/** Whether the current page is one of a folder's items. */
export const holdsCurrent = (item: SidebarItem): boolean => item.items?.some((one) => one.current) ?? false;

/** The ids of the folders that hold the current page. */
export const currentFolders = (groups: readonly SidebarGroup[]): string[] =>
  groups.flatMap((group) => group.items.filter(holdsCurrent).map((item) => item.id));

/** A top-level entry by its id. */
export const findTop = (groups: readonly SidebarGroup[], id: string): SidebarItem | undefined =>
  groups.flatMap((group) => group.items).find((item) => item.id === id);

/** What stands in for a missing icon. */
export const initial = (label: string): string => (Array.from(label.trim()).at(0) ?? "").toLocaleUpperCase();
