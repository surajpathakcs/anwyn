// Writes a light down as CSS gradients: one conic gradient for each run, and a soft round one for each spill.
import type { Light, Stop } from "./lights";
import type { Perimeter } from "./perimeter";
import { OUT, type Shape } from "./shape";

const n = (value: number, digits = 2): string => String(Number(value.toFixed(digits)));

function colour({ alpha, heat }: Pick<Stop, "alpha" | "heat">): string {
  const hot = `color-mix(in srgb,var(--anwyn-edge-hot) ${n(heat * 100, 1)}%,var(--anwyn-edge-light))`;
  return `color-mix(in srgb,${hot} ${n(alpha * 100, 1)}%,transparent)`;
}

/** The light along the edge, for a box as big as the element. */
export function ring(edge: Perimeter, light: Light): string {
  const runs = light.runs.map((stops) => {
    const from = edge.angle(stops[0].s);
    let last = 0;
    const list = stops.map((stop) => {
      last = Math.max(last, Math.min(360, edge.angle(stop.s) - from));
      return `${colour(stop)} ${n(last, 3)}deg`;
    });
    return `conic-gradient(from ${n(from % 360, 3)}deg,${list.join()})`;
  });
  const base = colour({ alpha: light.base, heat: 0 });
  return [...runs, `linear-gradient(${base},${base})`].join();
}

/** The light beside it, for a box that is `OUT` px bigger all round. */
export function spill(edge: Perimeter, light: Light, width: number, height: number): string {
  const list = light.spills.map(({ s, alpha, size, heat = 0 }) => {
    const { x, y } = edge.at(s);
    const place = `${n(x + width / 2 + OUT)}px ${n(y + height / 2 + OUT)}px`;
    // Falls away as light does, quickly and then slowly: two colours alone would show as a disc.
    const fades = [1, 0.5, 0.2, 0.055].map(
      (k, i) => `${colour({ alpha: alpha * k, heat: heat * k })} ${String(i * 23)}%`,
    );
    return `radial-gradient(circle ${n(size)}px at ${place},${fades.join()},transparent)`;
  });
  return list.length ? list.join() : "none";
}

/** Gives the light to the stylesheet, which draws it. */
export function write(root: HTMLElement, { edge, width, height }: Shape, light: Light, strength: number): void {
  root.style.setProperty("--anwyn-edge-ring", ring(edge, light));
  root.style.setProperty("--anwyn-edge-spill", spill(edge, light, width, height));
  root.style.setProperty("--anwyn-edge-level", strength.toFixed(3));
}
export function wipe(root: HTMLElement): void {
  for (const name of ["ring", "spill", "level"]) root.style.removeProperty(`--anwyn-edge-${name}`);
}
