import { useEffect, useRef, type KeyboardEvent, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { Linked, type LinkWith } from "../internal/linked";
import { focusable } from "./focusable";
import type { NavbarItem } from "./types";
import { useMark } from "./use-mark";
import { usePlace } from "./use-place";
import { useSheet } from "./use-sheet";

interface BarProps {
  items: readonly NavbarItem[];
  label: string;
  link: LinkWith;
  id: string;
}

const entryOf = (target: EventTarget): HTMLElement | null =>
  (target as Element).closest<HTMLElement>(".anwyn-navbar-entry");

/** The wide form: a row of links, and one sheet for every panel. */
export function Bar({ items, label, link, id }: BarProps): ReactElement {
  const nav = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const sheet = useSheet(nav);
  const { open, set, hover, stay } = sheet;
  const move = useMark(list, open, items.length);
  usePlace(nav, open);
  const shown = items.findIndex((item) => item.id === sheet.shown);
  const panelled = items.filter((item) => item.panel !== undefined);

  useEffect(() => {
    if (open === null) return;
    const header = nav.current?.closest("header");
    const press = (event: Event): void => {
      if (!nav.current?.contains(event.target as Node)) set(null);
    };
    const key = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const button = nav.current?.querySelector<HTMLElement>('[aria-expanded="true"]');
      const within = nav.current?.contains(document.activeElement);
      set(null);
      if (within) button?.focus({ preventScroll: true });
    };
    // Narrowed until the row is gone: the sheet goes with it.
    const watch = new ResizeObserver(() => {
      if (nav.current && getComputedStyle(nav.current).display === "none") set(null);
    });
    if (header) watch.observe(header);
    if (nav.current) watch.observe(nav.current);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", key);
    return () => {
      watch.disconnect();
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("keydown", key);
    };
  }, [open, set]);

  const panelOf = (itemId: string): HTMLElement | undefined =>
    [...(nav.current?.querySelectorAll<HTMLElement>(".anwyn-navbar-panel") ?? [])].find(
      (panel) => panel.dataset.anwynFor === itemId,
    );
  const enter = (itemId: string): boolean => {
    const panel = panelOf(itemId);
    const first = panel ? focusable(panel).at(0) : undefined;
    first?.focus();
    return first !== undefined;
  };

  // The panels sit after the row in the document, so Tab is led into the open one and out again.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const target = event.target as HTMLElement;
    const itemId = target.dataset.anwynItem;
    if (itemId !== undefined && items.some((item) => item.id === itemId && item.panel !== undefined)) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        flushSync(() => set(itemId));
        enter(itemId);
      } else if (event.key === "Tab" && !event.shiftKey && open === itemId && enter(itemId)) event.preventDefault();
      return;
    }
    if (event.key !== "Tab" || open === null) return;
    const panel = panelOf(open);
    if (!panel?.contains(target)) return;
    const inside = focusable(panel);
    if (target !== inside[event.shiftKey ? 0 : inside.length - 1]) return;
    const entries = [...(list.current?.querySelectorAll<HTMLElement>(".anwyn-navbar-entry") ?? [])];
    const at = entries.findIndex((entry) => entry.dataset.anwynItem === open);
    const next = event.shiftKey ? entries.at(at) : entries.at(at + 1);
    if (next) {
      event.preventDefault();
      next.focus();
      if (!event.shiftKey) set(null);
    } else {
      // Past the last: from its button the browser's own Tab carries on, now that the panel is shut.
      entries[at].focus();
      flushSync(() => set(null));
    }
  };

  return (
    <nav
      ref={nav}
      className="anwyn-navbar-nav"
      aria-label={label}
      data-anwyn-open={open === null ? undefined : ""}
      onKeyDown={onKeyDown}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") hover(null);
      }}
      onBlur={(event) => {
        const to = event.relatedTarget;
        if (to && !event.currentTarget.contains(to)) set(null);
      }}
    >
      <ul
        role="list"
        ref={list}
        className="anwyn-navbar-list"
        onPointerOver={(event) => {
          const entry = entryOf(event.target);
          if (!entry) return;
          move(entry);
          if (event.pointerType !== "mouse") return;
          const item = items.find((one) => one.id === entry.dataset.anwynItem);
          hover(item?.panel === undefined ? null : item.id);
        }}
        onPointerLeave={() => move(null)}
        onFocus={(event) => move(entryOf(event.target))}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) move(null);
        }}
      >
        {items.map((item, i) => (
          <li key={item.id}>
            {item.panel !== undefined ? (
              <button
                type="button"
                className="anwyn-navbar-entry"
                id={`${id}-button-${i}`}
                data-anwyn-item={item.id}
                data-anwyn-current={item.current ? "" : undefined}
                aria-current={item.current ? "true" : undefined}
                aria-expanded={open === item.id}
                aria-controls={`${id}-panel-${i}`}
                onClick={() => sheet.toggle(item.id)}
              >
                {item.label}
                <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                  <path d="m3 4.5 3 3 3-3" />
                </svg>
              </button>
            ) : item.href !== undefined ? (
              <Linked
                with={link}
                className="anwyn-navbar-entry"
                href={item.href}
                data-anwyn-item={item.id}
                aria-current={item.current ? "page" : undefined}
                onClick={() => set(null)}
              >
                {item.label}
              </Linked>
            ) : (
              <button
                type="button"
                className="anwyn-navbar-entry"
                data-anwyn-item={item.id}
                aria-current={item.current ? "true" : undefined}
              >
                {item.label}
              </button>
            )}
          </li>
        ))}
        <li className="anwyn-navbar-mark" aria-hidden="true" />
      </ul>
      {panelled.length ? (
        <div
          className="anwyn-navbar-drop"
          onPointerOver={(event) => {
            if (event.pointerType === "mouse") stay();
          }}
          onClick={(event) => {
            if ((event.target as Element).closest("a[href]")) set(null);
          }}
        >
          <div className="anwyn-navbar-bridge" />
          <div className="anwyn-navbar-sheet">
            {items.map((item, i) =>
              item.panel === undefined ? null : (
                <div
                  key={item.id}
                  className="anwyn-navbar-panel"
                  id={`${id}-panel-${i}`}
                  role="group"
                  aria-labelledby={`${id}-button-${i}`}
                  data-anwyn-for={item.id}
                  data-side={i === shown ? undefined : i < shown ? "before" : "after"}
                  inert={open !== item.id}
                >
                  {item.panel}
                </div>
              ),
            )}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
