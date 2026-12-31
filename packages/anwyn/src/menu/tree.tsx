// An open menu and its submenus: which row has the focus, the keys, the pointer, and leaving.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from "react";
import { useDomId } from "../internal/dom-id";
import { prefersReducedMotion, type Theme } from "../internal/media";
import { watchPlace } from "../internal/moved";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { isAction, search, step } from "./keys";
import { Panel, rowId } from "./panel";
import { placeRoot, placeSub, type Box, type Place } from "./place";
import { aiming, type Point } from "./safe";
import type { MenuAction, MenuItem } from "./types";

/** How long the mouse rests on a row before its submenu opens, and how long a move towards one is forgiven. */
const REST = 120;
const FORGIVE = 300;
/** A press let go this soon and this near was a click, and leaves the menu open. */
const CLICK_TIME = 250;
const CLICK_REACH = 4;
const BLINK = 140;

export interface Opening {
  anchor: Box;
  /** The element that opened it, which gets the focus back. */
  from: HTMLElement;
  /** Which row starts with the focus. None, for a pointer. */
  focus: "first" | "last" | "none";
  /** The mouse press that opened it, so letting go on a row chooses it. */
  press?: { x: number; y: number; time: number };
}

interface Level {
  /** Places of the rows whose submenus are out, one per level. */
  path: number[];
  active: (number | null)[];
}

interface TreeProps {
  base?: string;
  items: MenuItem[];
  label: string;
  align: "start" | "end";
  gap: number;
  theme: Theme;
  className?: string;
  opening: Opening | null;
  onClose: () => void;
}

const coarse = (): boolean => window.matchMedia("(pointer: coarse)").matches;

export function useTreeId(): string {
  return useDomId("anwyn-menu");
}

export function Tree({
  base = "",
  items,
  label,
  align,
  gap,
  theme,
  className,
  opening,
  onClose,
}: TreeProps): ReactElement {
  const [state, setState] = useState<Level>({ path: [], active: [null] });
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const blink = useRef<ReturnType<typeof setTimeout>>(undefined);
  const typed = useRef({ text: "", time: 0 });
  const point = useRef<Point>({ x: 0, y: 0 });
  const busy = useRef(false);
  const latest = useLatest({ state, onClose });

  // The rows of each level that is out.
  const levels: { items: MenuItem[]; parent?: MenuAction }[] = [{ items }];
  for (const at of opening ? state.path : []) {
    const parent = levels[levels.length - 1].items.at(at);
    if (!parent || !isAction(parent) || !parent.items) break;
    levels.push({ items: parent.items, parent });
  }
  const deep = levels.length - 1;

  const rest = (run: () => void, ms: number): void => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, ms);
  };
  const go = (level: number, index: number | null): void =>
    setState((s) => ({ path: s.path.slice(0, level), active: [...s.active.slice(0, level), index] }));
  const open = (level: number, index: number, enter: boolean): void => {
    const item = levels.at(level)?.items.at(index);
    if (!item || !isAction(item) || !item.items) return;
    setState((s) => ({
      path: [...s.path.slice(0, level), index],
      active: [...s.active.slice(0, level), index, enter ? step(item.items ?? [], null, 1) : null],
    }));
  };
  const leave = (refocus: boolean): void => {
    clearTimeout(timer.current);
    if (refocus) opening?.from.focus({ preventScroll: true });
    latest.current.onClose();
  };
  const back = (): void => go(deep - 1, state.path[deep - 1] ?? null);

  const choose = (level: number, index: number): void => {
    const item = levels.at(level)?.items.at(index);
    if (busy.current || !item || !isAction(item) || item.disabled) return;
    if (item.items) {
      clearTimeout(timer.current);
      open(level, index, true);
      return;
    }
    go(level, index);
    const done = (): void => {
      busy.current = false;
      // The focus goes back first, so onSelect may move it on.
      leave(true);
      item.onSelect?.();
    };
    if (prefersReducedMotion()) {
      done();
      return;
    }
    busy.current = true;
    panels.current[level]?.setAttribute("data-blink", "");
    blink.current = setTimeout(() => {
      panels.current[level]?.removeAttribute("data-blink");
      done();
    }, BLINK);
  };

  const move = (level: number, index: number, event: PointerEvent): void => {
    if (event.pointerType === "touch" || busy.current) return;
    const now = { x: event.clientX, y: event.clientY };
    const was = point.current;
    point.current = now;
    const item = levels.at(level)?.items.at(index);
    if (!item || !isAction(item) || item.disabled) return;
    const apply = (): void => {
      go(level, index);
      if (item.items) rest(() => open(level, index, false), REST);
    };
    const sub = panels.current[level + 1];
    if (state.path[level] === index && deep > level) {
      clearTimeout(timer.current);
      if (state.active[level] !== index || deep > level + 1) open(level, index, false);
    } else if (deep > level && sub && aiming(was, now, sub.getBoundingClientRect())) {
      rest(apply, FORGIVE);
    } else if (state.active[level] !== index || deep > level) {
      clearTimeout(timer.current);
      apply();
    }
  };

  // Showing, hiding and putting each level in its place.
  const shown = opening !== null;
  useIsoLayoutEffect(() => {
    const root = panels.current[0];
    if (!root) return;
    if (!opening) {
      clearTimeout(timer.current);
      delete root.dataset.placed;
      if ("hidePopover" in root) root.hidePopover();
      return;
    }
    busy.current = false;
    typed.current = { text: "", time: 0 };
    const first = opening.focus === "none" ? null : step(items, null, opening.focus === "first" ? 1 : -1);
    setState({ path: [], active: [first] });
  }, [opening]);

  useIsoLayoutEffect(() => {
    if (!opening) return;
    const view = { width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight };
    const rtl = getComputedStyle(opening.from).direction === "rtl";
    for (let level = 0; level <= deep; level++) {
      const el = panels.current[level];
      if (!el) continue;
      // An open one stays where it is.
      if (level > 0 && el.hasAttribute("data-placed")) continue;
      if (level === 0 && el.dataset.placed === String(opening.anchor.left + opening.anchor.top)) continue;
      if ("showPopover" in el) el.showPopover();
      const size = { width: el.offsetWidth, height: el.offsetHeight };
      let to: Place;
      if (level === 0) to = placeRoot(opening.anchor, size, view, { align, rtl, gap });
      else {
        const parent = panels.current[level - 1];
        const row = document.getElementById(rowId(base, level - 1, state.path[level - 1]));
        if (!parent || !row) continue;
        const under = parent.getBoundingClientRect();
        if (coarse()) {
          const top = Math.max(8, Math.min(under.top, view.height - 8 - size.height));
          to = { left: parent.offsetLeft, top, x: rtl ? "left" : "right", y: "top" };
        } else {
          to = placeSub(row.getBoundingClientRect(), under, size, view, { rtl, inset: row.offsetHeight / 6 });
        }
      }
      el.style.left = `${to.left}px`;
      el.style.top = `${to.top}px`;
      el.style.transformOrigin = `${to.x} ${to.y}`;
      el.dataset.placed = level === 0 ? String(opening.anchor.left + opening.anchor.top) : "";
    }
  });

  // The focus follows the highlight.
  const at = state.active[deep] ?? null;
  useEffect(() => {
    if (!shown) return;
    const row = at === null ? null : document.getElementById(rowId(base, deep, at));
    (row ?? panels.current[deep])?.focus({ preventScroll: true });
  }, [shown, base, deep, at, opening]);

  useEffect(() => {
    if (!opening) return;
    let press = opening.press;
    const hasMoved = watchPlace(opening.from);
    const within = (target: EventTarget | null): boolean =>
      target instanceof Node && panels.current.some((el) => el?.contains(target));
    const onDown = (event: globalThis.PointerEvent): void => {
      press = undefined;
      if (within(event.target)) return;
      if (
        event.target instanceof Node &&
        opening.from.contains(event.target) &&
        opening.from.hasAttribute("aria-haspopup")
      )
        return;
      latest.current.onClose();
    };
    const onUp = (event: globalThis.PointerEvent): void => {
      if (!press) return;
      const from = press;
      press = undefined;
      const near = Math.hypot(event.clientX - from.x, event.clientY - from.y) < CLICK_REACH;
      if (near || (event.button === 2 && event.timeStamp - from.time < CLICK_TIME)) return;
      const row = event.target instanceof Element ? event.target.closest<HTMLElement>(".anwyn-menu-row") : null;
      // click() so that a link is followed too.
      if (row && within(row)) row.click();
    };
    // Closing under a keyboard must not drop the focus along with the menu.
    const dismiss = (): void => {
      if (within(document.activeElement)) opening.from.focus({ preventScroll: true });
      latest.current.onClose();
    };
    // Only when what it hangs from moved: something elsewhere may scroll too.
    const onScroll = (): void => {
      if (hasMoved()) dismiss();
    };
    const onResize = (): void => dismiss();
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [opening, latest]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(blink.current);
    },
    [],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!opening) return;
    const rows = levels[deep].items;
    const item = at === null ? undefined : rows[at];
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const { key } = event;
    const goTo = (index: number | null): void => {
      clearTimeout(timer.current);
      go(deep, index);
    };
    if (key === "Tab") {
      // Back to the trigger, and the browser moves on from there.
      leave(true);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === "ArrowDown") goTo(step(rows, at, 1));
    else if (key === "ArrowUp") goTo(step(rows, at, -1));
    else if (key === "Home") goTo(step(rows, null, 1));
    else if (key === "End") goTo(step(rows, null, -1));
    else if (key === "Escape") {
      if (deep > 0) back();
      else leave(true);
    } else if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (deep > 0) back();
    } else if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      if (at !== null && item && isAction(item) && item.items) open(deep, at, true);
    } else {
      const found = key.length === 1 ? search(rows, typed.current, key, Date.now(), at) : null;
      if (found) {
        typed.current = found.typed;
        if (found.row !== null) goTo(found.row);
      } else if (key === "Enter" || key === " ") {
        // The way back is a button and answers for itself.
        if (event.target instanceof HTMLButtonElement) return;
        if (at === null) return;
        if (event.target instanceof HTMLAnchorElement) event.target.click();
        else choose(deep, at);
      } else return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const touch = shown && deep > 0 && coarse();
  return (
    // The wrapper takes no room; it is only here to hear the keys of every level.
    <div className="anwyn-menu-tree" onKeyDown={onKeyDown}>
      {levels.map((level, i) => (
        <Panel
          key={i === 0 ? "root" : `${i}-${level.parent?.id ?? ""}`}
          ref={(node) => {
            panels.current[i] = node;
          }}
          base={base}
          level={i}
          items={level.items}
          active={state.active[i] ?? null}
          out={i < deep ? state.path[i] : null}
          label={level.parent?.label ?? label}
          back={touch && i > 0 ? level.parent?.label : undefined}
          covered={touch && i < deep}
          theme={theme}
          className={className}
          onMove={move}
          onChoose={choose}
          onBack={back}
        />
      ))}
    </div>
  );
}
