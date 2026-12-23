// The running dock: the swell, the travelling name, sliding a finger along, keys and the hop. No React.
import { createLoop } from "../internal/loop";
import { damp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { bump, ease, grown, moveTo, nearest, type Amount } from "./swell";
import type { DockSide } from "./types";

/** A finger that has gone this far along is sliding, not tapping (px). */
const SLOP = 8;
/** From an icon to its name (px). */
const GAP = 14;

export interface DockOptions {
  nav: HTMLElement;
  side: DockSide;
  magnify: number;
  /** In icon widths. */
  reach: number;
}

/** Runs the dock in `nav`. Returns a function that stops and leaves it at rest. */
export function createDock({ nav, side, magnify, reach }: DockOptions): () => void {
  const upright = side !== "bottom";
  const items = [...nav.querySelectorAll<HTMLElement>(".anwyn-dock-item")];
  const hits = items.map((item) => item.querySelector<HTMLElement>(".anwyn-dock-hit"));
  const label = nav.querySelector<HTMLElement>(".anwyn-dock-label");
  const words = label?.firstElementChild;
  const centres = new Float64Array(items.length);
  const extra = new Float64Array(items.length);
  const amount: Amount = { value: 0, speed: 0 };
  let size = 0;
  let pitch = 0;
  let to = 0; // 1 while something is pointed at
  let at = 0; // where the swell is, along the row
  let target = 0;
  let direct = true; // a mouse or finger is followed exactly; a key is travelled to
  let named = -1;
  let lag = { x: 0, y: 0 }; // how far the name still is from the icon it now belongs to
  let where = { x: 0, y: 0 };
  let finger: { id: number; from: number; sliding: boolean } | null = null;
  let slid = false;

  const measure = (): void => {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      centres[i] = upright ? item.offsetTop + item.offsetHeight / 2 : item.offsetLeft + item.offsetWidth / 2;
    }
    size = items[0]?.offsetWidth ?? 0;
    // Items set apart are further from each other, so the closest pair tells.
    pitch = size;
    for (let i = 1; i < items.length; i++) {
      const gap = Math.abs(centres[i] - centres[i - 1]);
      pitch = i === 1 ? gap : Math.min(pitch, gap);
    }
  };

  const settle = (): void => {
    for (let i = 0; i < items.length; i++) {
      items[i].style.translate = "";
      const hit = hits[i];
      if (hit) hit.style.width = hit.style.height = "";
    }
    nav.style.removeProperty("--anwyn-dock-before");
    nav.style.removeProperty("--anwyn-dock-after");
    nav.style.removeProperty("--anwyn-dock-at");
  };

  const draw = (): void => {
    const most = prefersReducedMotion() ? 0 : (magnify - 1) * size * amount.value;
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      extra[i] = most * bump(at - centres[i], reach * size);
      total += extra[i];
    }
    const before = grown(at, centres, extra, pitch || 1);
    for (let i = 0; i < items.length; i++) {
      const shift = grown(centres[i], centres, extra, pitch || 1) - before;
      items[i].style.translate = upright ? `0 ${shift}px` : `${shift}px 0`;
      const hit = hits[i];
      if (hit) hit.style.width = hit.style.height = `${size + extra[i]}px`;
    }
    nav.style.setProperty("--anwyn-dock-before", `${before}px`);
    nav.style.setProperty("--anwyn-dock-after", `${total - before}px`);
    nav.style.setProperty("--anwyn-dock-at", `${at + before}px`);
    place(before);
  };

  const place = (before: number): void => {
    if (!label || named < 0 || named >= items.length) return;
    const item = items[named];
    const s = size + extra[named];
    const along = centres[named] + grown(centres[named], centres, extra, pitch || 1) - before;
    const x =
      side === "bottom"
        ? along
        : side === "left"
          ? item.offsetLeft + s + GAP
          : item.offsetLeft + item.offsetWidth - s - GAP;
    const y = side === "bottom" ? item.offsetTop + item.offsetHeight - s - GAP : along;
    where = { x: x + lag.x, y: y + lag.y };
    label.style.translate = `${where.x}px ${where.y}px`;
  };

  const loop = createLoop({
    target: nav,
    step: (dt) => {
      const still = prefersReducedMotion();
      let moving = false;
      if (still) amount.value = to;
      else moving = ease(amount, to, dt);
      at = direct || still ? target : damp(at, target, 18, dt);
      lag.x = still ? 0 : damp(lag.x, 0, 22, dt);
      lag.y = still ? 0 : damp(lag.y, 0, 22, dt);
      moving ||= Math.abs(at - target) > 0.2 || Math.abs(lag.x) + Math.abs(lag.y) > 0.2;
      draw();
      if (!moving && to === 0) settle();
      return moving;
    },
  });

  /** Puts the name on an icon. It glides there if it's already out. */
  const name = (index: number): void => {
    if (index === named || !label || !words) return;
    const out = nav.hasAttribute("data-anwyn-pointing");
    named = index;
    words.textContent = hits[index]?.getAttribute("data-anwyn-label") ?? "";
    lag = { x: 0, y: 0 };
    if (out) {
      const from = where;
      place(grown(at, centres, extra, pitch || 1));
      lag = { x: from.x - where.x, y: from.y - where.y };
      label.style.translate = `${from.x}px ${from.y}px`;
    }
  };

  const point = (along: number, follow: boolean, index = nearest(along, centres)): void => {
    direct = follow;
    target = along;
    // Nothing is swollen yet, so there's nowhere to travel from.
    if (amount.value === 0) at = along;
    to = 1;
    name(index);
    nav.setAttribute("data-anwyn-pointing", "");
    loop.wake();
  };
  const leave = (): void => {
    to = 0;
    nav.removeAttribute("data-anwyn-pointing");
    loop.wake();
  };

  const along = (event: PointerEvent): number => {
    const box = nav.getBoundingClientRect();
    return upright ? event.clientY - box.top - nav.clientTop : event.clientX - box.left - nav.clientLeft;
  };
  /** Whether a finger is still near enough to the row to mean it. */
  const near = (event: PointerEvent): boolean => {
    const box = nav.getBoundingClientRect();
    const [p, from, until] = upright ? [event.clientX, box.left, box.right] : [event.clientY, box.top, box.bottom];
    return p > from - size && p < until + size;
  };

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") {
      if (items.length && !size) measure();
      point(along(event), true);
      return;
    }
    if (event.pointerId !== finger?.id) return;
    const by = (upright ? event.clientY : event.clientX) - finger.from;
    finger.sliding ||= Math.abs(by) > SLOP;
    if (!finger.sliding) return;
    if (near(event)) point(along(event), true);
    else leave();
  };
  const onEnter = (): void => measure();
  const onDown = (event: PointerEvent): void => {
    nav.setAttribute("data-anwyn-pointed", "");
    slid = false;
    measure();
    if (event.pointerType === "touch") {
      finger = { id: event.pointerId, from: upright ? event.clientY : event.clientX, sliding: false };
    }
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== finger?.id) return;
    const { sliding } = finger;
    finger = null;
    if (!sliding) return;
    slid = true;
    leave();
    if (event.type === "pointerup" && near(event)) hits[nearest(along(event), centres)]?.click();
  };
  const onLeave = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") leave();
  };

  const onClick = (event: MouseEvent): void => {
    // The finger's own click, if the browser still sends one: the slide has already chosen.
    if (slid && event.detail > 0) {
      slid = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const hit = event.target instanceof Element ? event.target.closest(".anwyn-dock-hit") : null;
    const face = hit?.querySelector(".anwyn-dock-face");
    if (!face || prefersReducedMotion() || !("animate" in face)) return;
    const up = (px: number): string => (side === "bottom" ? `0 ${-px}px` : `${side === "left" ? px : -px}px 0`);
    face.animate(
      [0, 16, 0, 5, 0].map((px, i) => ({ translate: up(px), easing: i % 2 ? "ease-in" : "ease-out" })),
      { duration: 620 },
    );
  };

  const onFocus = (event: FocusEvent): void => {
    const index = hits.indexOf(event.target as HTMLElement);
    if (index < 0 || nav.hasAttribute("data-anwyn-pointed")) return;
    measure();
    point(centres[index], false, index);
  };
  const onBlur = (event: FocusEvent): void => {
    if (!(event.relatedTarget instanceof Node && nav.contains(event.relatedTarget))) leave();
  };
  const onKey = (event: KeyboardEvent): void => {
    nav.removeAttribute("data-anwyn-pointed");
    const from = hits.indexOf(event.target as HTMLElement);
    if (from < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      leave();
      return;
    }
    const rtl = getComputedStyle(nav).direction === "rtl";
    const next = moveTo(event.key, from, items.length, upright, rtl);
    if (next === null) return;
    event.preventDefault();
    hits[next]?.focus();
  };

  nav.addEventListener("pointerenter", onEnter);
  nav.addEventListener("pointermove", onMove);
  nav.addEventListener("pointerdown", onDown);
  nav.addEventListener("pointerup", onUp);
  nav.addEventListener("pointercancel", onUp);
  nav.addEventListener("pointerleave", onLeave);
  nav.addEventListener("click", onClick, true);
  nav.addEventListener("focusin", onFocus);
  nav.addEventListener("focusout", onBlur);
  nav.addEventListener("keydown", onKey);
  const sized =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          measure();
          if (to > 0) loop.wake();
        });
  sized?.observe(nav);

  return () => {
    loop.dispose();
    sized?.disconnect();
    nav.removeEventListener("pointerenter", onEnter);
    nav.removeEventListener("pointermove", onMove);
    nav.removeEventListener("pointerdown", onDown);
    nav.removeEventListener("pointerup", onUp);
    nav.removeEventListener("pointercancel", onUp);
    nav.removeEventListener("pointerleave", onLeave);
    nav.removeEventListener("click", onClick, true);
    nav.removeEventListener("focusin", onFocus);
    nav.removeEventListener("focusout", onBlur);
    nav.removeEventListener("keydown", onKey);
    nav.removeAttribute("data-anwyn-pointing");
    settle();
  };
}
