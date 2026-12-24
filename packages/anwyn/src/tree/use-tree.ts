// The tree's state and verbs: the chosen item, the tab stop, keys and presses.
import { useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { find as findTyped, isTyping, type, type Typed } from "../internal/typeahead";
import type { TreeLabels } from "./labels";
import { pathTo, showing, step } from "./rows";
import type { TreeProps } from "./types";
import { itemIn, useMoves } from "./use-moves";
import { useOpen } from "./use-open";

const idOf = (target: EventTarget): string | undefined =>
  (target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.id;

export function useTree(props: Omit<TreeProps, "label">, say: TreeLabels, root: RefObject<HTMLDivElement | null>) {
  const { items, selected, defaultSelected = null, onSelect } = props;
  const folders = useOpen(props);
  const moves = useMoves(props, say, root, folders);
  const [own, setOwn] = useState(defaultSelected);
  const chosen = selected === undefined ? own : selected;
  const [focused, setFocused] = useState<string | null>(null);
  const typed = useRef<Typed>({ text: "", time: 0 });

  const rows = showing(items, folders.open);
  const visible = (id: string | null): boolean => id !== null && rows.some((row) => row.item.id === id);
  const stop = [focused, chosen].find(visible) ?? rows.at(0)?.item.id;

  // A folder closed from outside must not take the focus with it.
  useIsoLayoutEffect(() => {
    const at = document.activeElement;
    if (stop !== undefined && at && root.current?.contains(at) && at.closest("[inert]"))
      itemIn(root.current, stop)?.focus();
  });

  const focus = (id: string): void => itemIn(root.current, id)?.focus();

  /** Chooses it, and opens or closes a folder. */
  const activate = (id: string): void => {
    const row = rows.find((one) => one.item.id === id);
    if (!row || row.item.disabled) return;
    if (selected === undefined) setOwn(id);
    onSelect?.(row.item);
    if (row.item.items) folders.change([id], !folders.open.has(id));
  };

  const onClick = (event: MouseEvent<HTMLElement>): void => {
    const id = idOf(event.target);
    if (id === undefined || !(event.target as Element).closest(".anwyn-tree-row")) return;
    focus(id);
    activate(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const id = idOf(event.target);
    const at = rows.findIndex((row) => row.item.id === id);
    if (id === undefined || at < 0 || event.altKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (event.ctrlKey || event.metaKey) {
      if (moves.byKey(id, event.key, rtl)) event.preventDefault();
      return;
    }
    const now = event.timeStamp;
    const typing = isTyping(typed.current, now);
    if (event.key === "Enter" || (event.key === " " && !typing)) {
      event.preventDefault();
      const link = itemIn(root.current, id)?.querySelector<HTMLElement>(":scope > .anwyn-tree-row > [href]");
      // The link's own click comes back here and chooses it.
      if (link) link.click();
      else activate(id);
      return;
    }
    const next = step(event.key, rows, at, folders.open, rtl);
    if (next) {
      event.preventDefault();
      if ("focus" in next) focus(next.focus);
      else if ("close" in next) folders.change([next.close], false);
      else folders.change(next.open, true);
      return;
    }
    if (event.key.length !== 1 || event.key === "*") return;
    typed.current = type(typed.current, event.key, now);
    const found = findTyped(
      rows.map((row) => ({ label: row.item.name })),
      typed.current.text,
      at,
    );
    if (found !== null) {
      event.preventDefault();
      focus(rows[found].item.id);
    }
  };

  return {
    open: folders.open,
    loading: folders.loading,
    chosen,
    chosenShows: visible(chosen),
    stop,
    path: new Set(chosen === null ? [] : pathTo(items, chosen)),
    shape: rows.map((row) => row.item.id).join("\n"),
    heard: moves.heard,
    handlers: {
      onClick,
      onKeyDown,
      onPointerDown: moves.onPointerDown,
      onFocus: (event: { target: EventTarget }) => setFocused(idOf(event.target) ?? null),
    },
  };
}
