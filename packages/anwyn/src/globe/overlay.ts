// What lies over the world: routes, places and their names. Written straight to the page for each frame.
import { clamp, easeInOutCubic } from "../internal/math";
import { EDGE, layOut, type Side, type Spot, type Tag } from "./layout";
import { arc, dot, linePath, project, toVec, type Axes, type Vec } from "./sphere";

/** Seconds a route takes to draw itself, and between one and the next. */
const DRAW = 1.5;
const NEXT = 0.16;

export interface Place {
  at: Vec;
  chosen: boolean;
}
interface Route {
  air: Vec[];
  ground: Vec[];
  /** Quieter, while a place it doesn't touch is chosen. */
  quiet: boolean;
}
export interface Frame {
  view: Axes;
  sun: Vec | null;
  /** The radius of the world, in px. */
  radius: number;
}

export interface Overlay {
  places(
    at: readonly (readonly [number, number])[],
    routes: readonly (readonly [number, number])[],
    chosen: number,
  ): void;
  /** Lets the routes draw themselves, or shows them whole. */
  start(whole: boolean): void;
  /** True while a route is still drawing. */
  step(dt: number): boolean;
  draw(frame: Frame): void;
  /** Which place is under a point, by its name or within a finger of it. -1 for none. */
  hit(x: number, y: number): number;
  dispose(): void;
}

export function createOverlay(layer: HTMLElement, pins: HTMLElement, svg: SVGSVGElement, wake: () => void): Overlay {
  let places: Place[] = [];
  let routes: Route[] = [];
  let since = -1;
  let radius = 0;
  let spots: Spot[] = [];
  let points: Vec[] = [];
  let sides: Side[] = [];
  const sizes = new Map<Element, { width: number; height: number }>();
  const paths = [...svg.querySelectorAll("path")];
  const tagOf = (i: number): HTMLElement | undefined => layer.children[i] as HTMLElement | undefined;
  const sizeOf = (i: number): { width: number; height: number } =>
    sizes.get(layer.children[i]) ?? { width: 0, height: 0 };

  const watch = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const el = target as HTMLElement;
      sizes.set(el, { width: el.offsetWidth, height: el.offsetHeight });
    }
    wake();
  });
  watch.observe(layer);
  const total = (): number => DRAW + Math.max(0, routes.length - 1) * NEXT;

  return {
    places(at, pairs, chosen) {
      const vecs = at.map(([lat, lng]) => toVec(lat, lng));
      places = vecs.map((v, i) => ({ at: v, chosen: i === chosen }));
      routes = pairs.map(([a, b]) => ({
        ...arc(vecs[a], vecs[b]),
        quiet: chosen >= 0 && a !== chosen && b !== chosen,
      }));
      sides = places.map((_, i) => sides[i] ?? -1);
      const now = new Set<Element>([layer, ...layer.children]);
      for (const el of sizes.keys()) {
        if (now.has(el)) continue;
        watch.unobserve(el);
        sizes.delete(el);
      }
      for (const el of now) if (!sizes.has(el)) watch.observe(el);
    },
    start(whole) {
      if (since < 0 || whole) since = whole ? Infinity : 0;
    },
    step(dt) {
      if (since < 0 || since >= total()) return false;
      since += dt;
      return true;
    },
    draw({ view, sun, radius: r }) {
      radius = r;
      const { width, height } = sizes.get(layer) ?? { width: 2 * r, height: 2 * r };
      // On the ground, the dark edge of those that aren't quiet, the quiet ones, and the rest.
      const d = ["", "", "", ""];
      routes.forEach(({ air, ground, quiet }, i) => {
        const share = since < 0 ? 0 : easeInOutCubic(clamp((since - i * NEXT) / DRAW));
        if (share <= 0) return;
        d[0] += linePath(ground, view, share);
        const line = linePath(air, view, share);
        d[quiet ? 2 : 3] += line;
        if (!quiet) d[1] += line;
      });
      paths.forEach((path, i) => path.setAttribute("d", d[i]));

      points = places.map(({ at }) => project(at, view));
      const tags: Tag[] = places.map(({ chosen }, i) => {
        const [x, y, z] = points[i];
        return { x: width / 2 + x * r, y: height / 2 - y * r, z, ...sizeOf(i), chosen, side: sides[i] };
      });
      spots = layOut(tags, width, height);
      sides = spots.map(({ side }) => side);
      tags.forEach(({ x, y, z }, i) => {
        const pin = pins.children[i] as HTMLElement | undefined;
        const tag = tagOf(i);
        if (!pin || !tag) return;
        pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        pin.style.opacity = String(clamp(z / EDGE));
        pin.toggleAttribute("data-anwyn-lamp", sun !== null && dot(places[i].at, sun) < -0.02);
        const { side, left, top } = spots[i];
        tag.toggleAttribute("data-anwyn-shown", side >= 0);
        // A name that goes stays with its place while it fades.
        if (side >= 0) tag.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      });
    },
    hit(x, y) {
      const named = spots.findIndex(({ side, left, top }, i) => {
        const { width, height } = sizeOf(i);
        return side >= 0 && x >= left && x <= left + width && y >= top && y <= top + height;
      });
      if (named >= 0) return named;
      let best = -1;
      let nearest = 24;
      const { width: w, height: h } = sizes.get(layer) ?? { width: 0, height: 0 };
      points.forEach(([px, py, z], i) => {
        const far = Math.hypot(w / 2 + px * radius - x, h / 2 - py * radius - y);
        if (z > 0 && far < nearest) [best, nearest] = [i, far];
      });
      return best;
    },
    dispose() {
      watch.disconnect();
    },
  };
}
