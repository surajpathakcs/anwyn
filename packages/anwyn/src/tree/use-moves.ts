// Moving by drag or by keys: asking for it, keeping the focus on what moved, and saying what happened.
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useLatest } from "../internal/ref";
import { drag } from "./drag";
import type { TreeLabels } from "./labels";
import { dropPlace, find, keyPlace, moved, type Place } from "./move";
import type { TreeProps } from "./types";
import type { useOpen } from "./use-open";

export const itemIn = (root: HTMLElement | null, id: string): HTMLElement | undefined =>
  [...(root?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])].find((el) => el.dataset.id === id);

const WAYS = { ArrowUp: "up", ArrowDown: "down", ArrowRight: "in", ArrowLeft: "out" } as const;

export function useMoves(
  props: Pick<TreeProps, "items" | "onMove">,
  say: TreeLabels,
  root: RefObject<HTMLDivElement | null>,
  folders: ReturnType<typeof useOpen>,
) {
  const latest = useLatest({ ...props, say, folders });
  const [heard, setHeard] = useState("");
  const off = useRef<(() => void) | null>(null);
  useEffect(() => () => off.current?.(), []);

  const nameOf = (id: string): string => find(latest.current.items, id)?.item.name ?? "";

  const put = (id: string, place: Place | null): void => {
    const { items, onMove } = latest.current;
    const next = place && moved(items, id, place);
    if (!next || !onMove) {
      setHeard(latest.current.say.refused(nameOf(id)));
      return;
    }
    const had = root.current?.contains(document.activeElement);
    const { to, index } = next.move;
    flushSync(() => {
      onMove(next.items, next.move);
    });
    const now = find(latest.current.items, id);
    const taken = now !== null && (now.parent?.id ?? null) === to && now.index === index;
    if (taken && to !== null)
      flushSync(() => {
        latest.current.folders.change([to], true);
      });
    if (had) itemIn(root.current, id)?.focus();
    const words = latest.current.say;
    setHeard(
      taken
        ? words.moved(now.item.name, now.parent?.name ?? words.top, index + 1, now.siblings.length)
        : words.refused(nameOf(id)),
    );
  };

  /** Ctrl or Cmd with an arrow. */
  const byKey = (id: string, key: string, rtl: boolean): boolean => {
    const { items, onMove } = latest.current;
    if (!onMove || !(key in WAYS) || find(items, id)?.item.disabled) return false;
    let way: "up" | "down" | "in" | "out" = WAYS[key as keyof typeof WAYS];
    if (rtl && (way === "in" || way === "out")) way = way === "in" ? "out" : "in";
    put(id, keyPlace(items, id, way));
    return true;
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>): void => {
    const item = (event.target as Element).closest(".anwyn-tree-row")?.parentElement;
    const id = item?.dataset.id;
    const { items, onMove } = latest.current;
    if (!root.current || !item || id === undefined || !onMove || event.button !== 0) return;
    if (find(items, id)?.item.disabled) return;
    off.current?.();
    off.current = drag(root.current, item, event, {
      lift: () => setHeard(latest.current.say.lifted(nameOf(id))),
      place: (over, zone) => dropPlace(latest.current.items, id, over, zone, latest.current.folders.open.has(over)),
      rest: (over) => latest.current.folders.change([over], true),
      end(place) {
        if (place) put(id, place);
        else setHeard(latest.current.say.returned(nameOf(id)));
      },
    });
  };

  return { heard, byKey, onPointerDown };
}
