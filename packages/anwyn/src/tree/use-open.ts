// Which folders are open, and the loading of those that have nothing yet.
import { useEffect, useRef, useState } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { find } from "./move";
import { folderIds } from "./rows";
import type { TreeProps } from "./types";

export function useOpen({ items, open, defaultOpen, onOpenChange, onLoad }: Omit<TreeProps, "label">) {
  const [own, setOwn] = useState<readonly string[]>(() =>
    defaultOpen === "all" ? folderIds(items) : (defaultOpen ?? []),
  );
  const list = open ?? own;
  const latest = useLatest({ items, controlled: open !== undefined, onOpenChange, onLoad });
  // Changed at once, so that two changes in one go add up.
  const current = useRef(list);
  useIsoLayoutEffect(() => {
    current.current = list;
  });
  const [loading, setLoading] = useState<ReadonlySet<string>>(new Set<string>());
  const asked = useRef(new Set<string>());

  const change = (ids: readonly string[], to: boolean): void => {
    const now = latest.current;
    const next = new Set(current.current);
    for (const id of ids) {
      if (to) next.add(id);
      else next.delete(id);
    }
    if (next.size === current.current.length && current.current.every((id) => next.has(id))) return;
    const all = [...next];
    current.current = all;
    if (!now.controlled) setOwn(all);
    now.onOpenChange?.(all);
  };

  const key = list.join("\n");
  useEffect(() => {
    const { items: all, onLoad: load } = latest.current;
    if (!load) return;
    for (const id of current.current) {
      const item = find(all, id)?.item;
      if (item?.items?.length !== 0 || asked.current.has(id)) continue;
      asked.current.add(id);
      const busy = (is: boolean): void =>
        setLoading((was) => {
          const next = new Set(was);
          if (is) next.add(id);
          else next.delete(id);
          return next;
        });
      busy(true);
      load(item).then(
        () => busy(false),
        () => {
          // Closed again, so that opening it asks again.
          asked.current.delete(id);
          busy(false);
          change([id], false);
        },
      );
    }
    // `change` only reads the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the open folders change
  }, [key]);

  return { open: new Set(list), loading, change };
}
