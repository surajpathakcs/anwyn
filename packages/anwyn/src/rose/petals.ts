import { TAU } from "../internal/math";
import { fillNormals, surface } from "./surface";

const NX = 36; // across each petal, base → rim
const NT = 1900; // along the spiral, outer petals → heart
const SPIRAL_FROM = -1.15 * Math.PI;
const SPIRAL_TO = 15 * Math.PI;
// Petals are numbered from the outside in; one petal spans 1/3.6 of a turn.
const FIRST_PETAL = Math.floor((3.6 * SPIRAL_FROM) / TAU);
export const PETALS = Math.floor((3.6 * SPIRAL_TO) / TAU) - FIRST_PETAL + 1;

/**
 * The head. `shape(open, size, wilt)` re-poses it: open 0 is a closed bud, 1 the full rose;
 * as it wilts the petal rims roll back and the petals crinkle.
 */
export function petals() {
  const s = surface(NX * NT, 1);
  s.petal = new Int16Array(NX * NT);
  s.dry = new Float32Array(NX * NT);
  const cos = new Float32Array(NT);
  const sin = new Float32Array(NT);
  const spread = new Float32Array(NT);
  const cup = new Float32Array(NT);
  const bend = new Float32Array(NX);
  for (let i = 0; i < NX; i++) {
    const x = i / (NX - 1);
    bend[i] = 2 * (x * x - x) ** 2;
  }
  for (let j = 0; j < NT; j++) {
    const t = SPIRAL_FROM + ((SPIRAL_TO - SPIRAL_FROM) * j) / (NT - 1);
    cos[j] = Math.cos(t);
    sin[j] = Math.sin(t);
    spread[j] = Math.exp(-t / (8 * Math.PI));
    const m = (((3.6 * t) % TAU) + TAU) % TAU;
    cup[j] = 1 - (1 - m / Math.PI) ** 4 / 2;
    const heart = 0.82 + 0.18 * (1 - j / (NT - 1)); // the inner petals sit a little in shadow
    for (let i = 0; i < NX; i++) {
      const base = Math.min(1, i / (NX - 1) / 0.75);
      s.ao[j * NX + i] = (0.5 + 0.5 * base * base * (3 - 2 * base)) * heart;
      s.petal[j * NX + i] = Math.floor((3.6 * t) / TAU) - FIRST_PETAL;
      // Rims dry before bases, outer petals before the heart.
      s.dry[j * NX + i] = 0.65 * (i / (NX - 1)) + 0.35 * (1 - s.petal[j * NX + i] / (PETALS - 1));
    }
  }
  const shape = (open: number, size: number, wilt: number) => {
    for (let j = 0; j < NT; j++) {
      const p = (Math.PI / 2) * spread[j] * open;
      let sp = Math.sin(p);
      let cp = Math.cos(p);
      const u = cup[j] * size;
      for (let i = 0; i < NX; i++) {
        const x = i / (NX - 1);
        if (wilt > 0.001) {
          const q = p * (1 + 0.7 * wilt * x * x);
          sp = Math.sin(q);
          cp = Math.cos(q);
        }
        const y = bend[i] * sp;
        const r = u * (x * sp + y * cp) + (wilt > 0.001 ? wilt * 0.025 * size * Math.sin(x * 23 + j * 0.37) : 0);
        const k = j * NX + i;
        s.x[k] = r * cos[j];
        s.y[k] = r * sin[j];
        s.z[k] = u * (x * cp - y * sp);
      }
    }
    fillNormals(s, NT, NX);
  };
  return { s, shape };
}
