// The rows that are showing, in order, and what the arrows do among them. Pure.
import type { TreeItem } from "./types";

export interface Row {
  item: TreeItem;
  parent: string | null;
}

export function showing(items: readonly TreeItem[], open: ReadonlySet<string>, parent: string | null = null): Row[] {
  return items.flatMap((item) => [
    { item, parent },
    ...(item.items && open.has(item.id) ? showing(item.items, open, item.id) : []),
  ]);
}

export function folderIds(items: readonly TreeItem[]): string[] {
  return items.flatMap((item) => (item.items ? [item.id, ...folderIds(item.items)] : []));
}

/** The folders `id` is inside, from the top down. Empty when it isn't there. */
export function pathTo(items: readonly TreeItem[], id: string): string[] {
  for (const item of items) {
    if (item.id === id) return [];
    if (!item.items) continue;
    const rest = pathTo(item.items, id);
    if (rest.length > 0 || item.items.some((one) => one.id === id)) return [item.id, ...rest];
  }
  return [];
}

export type Step = { focus: string } | { open: string[] } | { close: string } | null;

/** What a moving key does from the row `at`. `rtl` turns Left and Right. */
export function step(key: string, rows: readonly Row[], at: number, open: ReadonlySet<string>, rtl: boolean): Step {
  const { item, parent } = rows[at];
  const to = (index: number): Step => {
    const row = rows.at(Math.max(0, Math.min(rows.length - 1, index)));
    return row ? { focus: row.item.id } : null;
  };
  const inward = rtl ? "ArrowLeft" : "ArrowRight";
  const outward = rtl ? "ArrowRight" : "ArrowLeft";
  if (key === "ArrowDown") return to(at + 1);
  if (key === "ArrowUp") return to(at - 1);
  if (key === "Home") return to(0);
  if (key === "End") return to(rows.length - 1);
  if (key === "*") {
    const shut = rows.filter((row) => row.parent === parent && row.item.items && !row.item.disabled);
    return { open: shut.map((row) => row.item.id) };
  }
  if (key === inward && item.items && !item.disabled) {
    if (!open.has(item.id)) return { open: [item.id] };
    return rows.at(at + 1)?.parent === item.id ? to(at + 1) : null;
  }
  if (key === outward) {
    if (item.items && open.has(item.id) && !item.disabled) return { close: item.id };
    return parent === null ? null : { focus: parent };
  }
  return null;
}
