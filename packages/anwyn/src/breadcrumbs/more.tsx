// The dots, and the small menu of the crumbs they hold.
import { useEffect, useRef, useState, type ElementType, type KeyboardEvent, type ReactElement } from "react";
import { useClickType } from "../internal/click-type";
import { useHighlight } from "../internal/highlight";
import { Linked, type LinkWith } from "../internal/linked";
import type { Theme } from "../internal/media";
import { watchPlace } from "../internal/moved";
import { useIsoLayoutEffect } from "../internal/ref";
import { moveTo } from "../internal/tab-keys";
import { find, isTyping, type } from "../internal/typeahead";
import { place } from "./place";
import type { BreadcrumbsItem } from "./types";

/** A press that moves this far before it's let go was meant for a row (px). */
const DRAG = 6;
const KEYS: Record<string, string> = { ArrowDown: "ArrowRight", ArrowUp: "ArrowLeft", Home: "Home", End: "End" };

interface MoreProps {
  items: readonly BreadcrumbsItem[];
  id: string;
  label: string;
  link: LinkWith;
  theme: Theme;
}

export function More({ items, id, label, link, theme }: MoreProps): ReactElement {
  const dots = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const typed = useRef({ text: "", time: 0 });
  const click = useClickType();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const shown = open && items.length > 0;
  useHighlight(menu, active === null ? undefined : `${id}-${active}`, `${shown}:${items.length}`);

  const show = (at: number | null): void => {
    typed.current = { text: "", time: 0 };
    setActive(at);
    setOpen(true);
  };
  const close = (): void => {
    // The focus is in the menu, which is about to be hidden.
    if (menu.current?.contains(document.activeElement)) dots.current?.focus({ preventScroll: true });
    setOpen(false);
  };

  useIsoLayoutEffect(() => {
    const el = menu.current;
    if (!shown || !el || !dots.current) return;
    if ("showPopover" in el) el.showPopover();
    const view = { width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight };
    const rtl = getComputedStyle(el).direction === "rtl";
    const size = { width: el.offsetWidth, height: el.offsetHeight };
    const { left, top, up } = place(dots.current.getBoundingClientRect(), size, view, rtl);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.transformOrigin = `${rtl ? "right" : "left"} ${up ? "bottom" : "top"}`;
    return () => {
      if ("hidePopover" in el) el.hidePopover();
    };
  }, [shown, items.length]);

  useEffect(() => {
    if (!shown) return;
    const row = active === null ? null : document.getElementById(`${id}-${active}`);
    (row ?? menu.current)?.focus({ preventScroll: true });
  }, [shown, active, id]);

  useEffect(() => {
    if (!shown || !dots.current) return;
    const hasMoved = watchPlace(dots.current);
    const inside = (event: Event): boolean => event.target instanceof Node && !!menu.current?.contains(event.target);
    const leave = (): void => {
      if (menu.current?.contains(document.activeElement)) dots.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    const onDown = (event: Event): void => {
      if (!inside(event) && !(event.target instanceof Node && dots.current?.contains(event.target))) setOpen(false);
    };
    const onUp = (event: PointerEvent): void => {
      const from = press.current;
      press.current = null;
      if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) < DRAG || !inside(event)) return;
      if (event.target instanceof Element) event.target.closest<HTMLElement>('[role="menuitem"]')?.click();
    };
    // Only when the dots moved: something elsewhere may scroll too.
    const onScroll = (): void => {
      if (hasMoved()) leave();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", leave);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", leave);
    };
  }, [shown]);

  const onKeyDown = (event: KeyboardEvent): void => {
    const { key } = event;
    if (key === "Tab") {
      // Back to the dots, and the browser goes on from there.
      close();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const from = active ?? (key === "ArrowUp" ? 0 : -1);
    const to = key in KEYS ? moveTo(KEYS[key], from, items.length, false) : null;
    if (to !== null) setActive(to);
    else if (key === "Escape") close();
    else if (key === " " && !isTyping(typed.current, event.timeStamp)) {
      if (active !== null) document.getElementById(`${id}-${active}`)?.click();
    } else if (key.length === 1) {
      typed.current = type(typed.current, key, event.timeStamp);
      const found = find(items, typed.current.text, active ?? -1);
      if (found !== null) setActive(found);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <>
      <button
        ref={dots}
        type="button"
        className="anwyn-crumbs-crumb anwyn-crumbs-dots"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={shown}
        aria-controls={shown ? id : undefined}
        onPointerDown={(event) => {
          click.onPointerDown(event);
          if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey) return;
          // Keeps the focus where the menu puts it.
          event.preventDefault();
          press.current = { x: event.clientX, y: event.clientY };
          if (shown) close();
          else show(null);
        }}
        onClick={(event) => {
          // A mouse was answered on the way down. A click with no count is the keyboard's.
          if (click.typeOf(event) === "mouse" && event.detail > 0) return;
          if (shown) close();
          else show(event.detail === 0 ? 0 : null);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show(event.key === "ArrowDown" ? 0 : items.length - 1);
        }}
      >
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M3.25 7a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zm4.75 0a1.15 1.15 0 1 1 0 2.3A1.15 1.15 0 0 1 8 7zm4.75 0a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z" />
        </svg>
      </button>
      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label={label}
        tabIndex={-1}
        popover="manual"
        className="anwyn-crumbs-menu"
        data-anwyn-theme={theme}
        data-none={active === null ? "" : undefined}
        onKeyDown={onKeyDown}
      >
        <span className="anwyn-crumbs-mark" aria-hidden="true" />
        {items.map((item, i) => {
          const still = item.href === undefined && !item.onSelect;
          const Row = (still ? "span" : item.href === undefined ? "button" : Linked) as ElementType;
          return (
            <Row
              key={i}
              {...(Row === Linked ? { with: link } : null)}
              id={`${id}-${i}`}
              role="menuitem"
              tabIndex={-1}
              className="anwyn-crumbs-row"
              href={item.href}
              type={Row === "button" ? "button" : undefined}
              aria-disabled={still ? true : undefined}
              onPointerMove={(event: { pointerType: string }) => {
                if (event.pointerType !== "touch") setActive(i);
              }}
              onClick={() => {
                if (still) return;
                close();
                item.onSelect?.();
              }}
            >
              {item.icon !== undefined ? (
                <span className="anwyn-crumbs-icon" aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              <span className="anwyn-crumbs-words">{item.label}</span>
            </Row>
          );
        })}
      </div>
    </>
  );
}
