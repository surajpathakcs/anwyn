// Moving things about in a tree. Pure: the items given are never changed.
import type { TreeItem, TreeMove } from "./types";

export interface Found {
  item: TreeItem;
  parent: TreeItem | null;
  index: number;
  siblings: readonly TreeItem[];
}

export function find(items: readonly TreeItem[], id: string, parent: TreeItem | null = null): Found | null {
  for (const [index, item] of items.entries()) {
    if (item.id === id) return { item, parent, index, siblings: items };
    const inside = item.items && find(item.items, id, item);
    if (inside) return inside;
  }
  return null;
}

/** A place: a folder (null for the top) and an index among what's there once the moved one is gone. */
export interface Place {
  to: string | null;
  index: number;
}

function edit(
  items: readonly TreeItem[],
  folder: string | null,
  change: (inside: readonly TreeItem[]) => TreeItem[],
): TreeItem[] {
  if (folder === null) return change(items);
  return items.map((item) => {
    if (!item.items) return item;
    if (item.id === folder) return { ...item, items: change(item.items) };
    return { ...item, items: edit(item.items, folder, change) };
  });
}

/** The tree after the move, or null when it can't be done or nothing would change. */
export function moved(
  items: readonly TreeItem[],
  id: string,
  place: Place,
): { items: TreeItem[]; move: TreeMove } | null {
  const found = find(items, id);
  if (!found || place.to === id || (found.item.items && find(found.item.items, place.to ?? ""))) return null;
  if (place.to !== null && !find(items, place.to)?.item.items) return null;
  const from = found.parent?.id ?? null;
  const without = edit(items, from, (inside) => inside.filter((item) => item.id !== id));
  const room = place.to === null ? without.length : (find(without, place.to)?.item.items?.length ?? 0);
  const index = Math.max(0, Math.min(room, place.index));
  if (from === place.to && index === found.index) return null;
  return {
    items: edit(without, place.to, (inside) => [...inside.slice(0, index), found.item, ...inside.slice(index)]),
    move: { item: id, from, to: place.to, index },
  };
}

/** Where Ctrl with an arrow takes it: along its siblings, out of its folder, or into the folder above it. */
export function keyPlace(items: readonly TreeItem[], id: string, way: "up" | "down" | "in" | "out"): Place | null {
  const found = find(items, id);
  if (!found) return null;
  const { parent, index, siblings } = found;
  const to = parent?.id ?? null;
  if (way === "up") return index > 0 ? { to, index: index - 1 } : null;
  if (way === "down") return index < siblings.length - 1 ? { to, index: index + 1 } : null;
  if (way === "out") {
    const above = parent && find(items, parent.id);
    return above ? { to: above.parent?.id ?? null, index: above.index + 1 } : null;
  }
  const before = siblings.at(index - 1);
  return index > 0 && before?.items && !before.disabled ? { to: before.id, index: before.items.length } : null;
}

export type Zone = "before" | "into" | "after";

/** Where letting go over a row would put it. `open` says whether that row is an open folder. */
export function dropPlace(
  items: readonly TreeItem[],
  id: string,
  over: string,
  zone: Zone,
  open: boolean,
): Place | null {
  const target = find(items, over);
  const source = find(items, id);
  if (!target || !source || over === id) return null;
  let place: Place;
  if (zone === "into") place = { to: over, index: Infinity };
  else if (zone === "after" && open && target.item.items?.length) place = { to: over, index: 0 };
  else {
    const to = target.parent?.id ?? null;
    const gap = (source.parent?.id ?? null) === to && source.index < target.index ? 1 : 0;
    place = { to, index: target.index - gap + (zone === "after" ? 1 : 0) };
  }
  const result = moved(items, id, place);
  return result ? { to: result.move.to, index: result.move.index } : null;
}
