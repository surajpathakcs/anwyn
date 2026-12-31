"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode, type RefObject } from "react";

interface Row<T> {
  item: T;
  key: string;
  isNew: boolean;
  isGone: boolean;
}

function focusOn(element: HTMLElement | null | undefined): void {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
}

/**
 * Keeps the keyboard's place when the row it's in goes. A browser would drop it, and the next Tab would start from the top
 * of the page. It moves to the row after it, or before it, or to the page when none are left.
 */
function useKeptFocus(list: RefObject<HTMLUListElement | null>, gone: string) {
  /** The row they were in last, even if a dialog has the focus now. */
  const last = useRef("");

  useEffect(() => {
    const row = [...(list.current?.children ?? [])].find((one) => (one as HTMLElement).dataset.key === last.current);
    if (!row || !(row as HTMLElement).inert) return;
    const move = () => {
      // Whatever is open has the focus. When it closes, its close is heard below.
      if (document.querySelector("dialog:modal")) return;
      const { activeElement } = document;
      const isLost =
        !activeElement ||
        activeElement === document.body ||
        // `confirm` gives the focus to the whole list when the row it was asked from has gone.
        activeElement === row.parentElement ||
        row.contains(activeElement);
      if (isLost) {
        const rows = [...(row.parentElement?.children ?? [])] as HTMLElement[];
        const at = rows.indexOf(row as HTMLElement);
        const next = rows.slice(at).find((one) => !one.inert) ?? rows.slice(0, at).findLast((one) => !one.inert);
        focusOn(next ?? row.closest<HTMLElement>("main, dialog"));
      }
      last.current = "";
    };
    // After the dialog that asked has given the focus back.
    const soon = () => setTimeout(move, 0);
    const timer = soon();
    document.addEventListener("close", soon, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("close", soon, true);
    };
  }, [list, gone]);

  // The whole list may go with its last row.
  useLayoutEffect(() => {
    const element = list.current;
    return () => {
      const home = element?.closest<HTMLElement>("main, dialog");
      if (!element?.contains(document.activeElement)) return;
      setTimeout(() => {
        if (document.activeElement === document.body) focusOn(home);
      }, 0);
    };
  }, [list]);

  return (event: FocusEvent<HTMLElement>) => {
    last.current = event.currentTarget.dataset.key ?? "";
  };
}

/** A list whose rows open when they arrive and fold when they leave, so nothing jumps. */
export function SoftList<T>({
  items,
  idOf,
  children,
}: {
  items: readonly T[];
  idOf: (item: T) => string;
  children: (item: T) => ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(items);
  const [rows, setRows] = useState<Row<T>[]>(() =>
    items.map((item) => ({ item, key: idOf(item), isNew: false, isGone: false })),
  );
  if (seen !== items) {
    setSeen(items);
    const now = new Map(items.map((item) => [idOf(item), item]));
    const kept = rows.map((row): Row<T> => {
      if (!now.has(row.key)) return { ...row, isGone: true };
      const item = now.get(row.key) as T;
      now.delete(row.key);
      return { ...row, item, isGone: false };
    });
    setRows([...kept, ...[...now].map(([key, item]): Row<T> => ({ item, key, isNew: true, isGone: false }))]);
  }
  const drop = (key: string) => setRows((old) => old.filter((row) => row.key !== key || !row.isGone));
  const remember = useKeptFocus(
    list,
    rows
      .filter(({ isGone }) => isGone)
      .map(({ key }) => key)
      .join(" "),
  );

  return (
    <ul ref={list}>
      {rows.map(({ item, key, isNew, isGone }) => (
        <li
          key={key}
          data-key={key}
          inert={isGone}
          onFocus={remember}
          onTransitionEnd={(event) => {
            if (isGone && event.target === event.currentTarget && event.propertyName === "grid-template-rows")
              drop(key);
          }}
          className={`group grid rounded-lg outline-offset-4 transition-[grid-template-rows,opacity] duration-380 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:duration-1 ${
            isGone ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"
          } ${isNew ? "starting:grid-rows-[0fr] starting:opacity-0" : ""}`}
        >
          <div className="min-h-0 min-w-0 overflow-clip [overflow-clip-margin:4px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border py-4">
              {children(item)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
