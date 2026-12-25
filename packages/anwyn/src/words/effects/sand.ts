// The word is a layer of sand. A wind takes it from its first letter on; what it carries comes down as the next word.
import { clamp, smoothstep } from "../../internal/math";
import type { Effect, Shot } from "../scene";
import { copyOf } from "../scene";
import { cased, colourOf, runs } from "./printed";

const LENGTH = 2.5;
/** When the wind has reached the end of the word, and when the first grains land. */
const SWEEP = 0.62;
const LAND = 0.78;
const MOST = 20_000;

interface Grains {
  count: number;
  /** Px of the screen on a side. */
  size: number;
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  /** The colour it has in the word: an emoji has many. */
  c: Uint8Array;
  /** Four numbers of its own for each grain, from 0 to 1. */
  own: Float32Array;
}

export const effect: Effect = (scene) => {
  const { layer, from, to, em, rtl, random } = scene;
  const old = copyOf(scene, "from");
  const word = copyOf(scene, "to");
  const canvas = document.createElement("canvas");
  canvas.className = "anwyn-words-canvas";
  layer.append(canvas);

  // Room for what flies, but never past the page's own edge: that would make it scroll sideways.
  const place = layer.getBoundingClientRect();
  const page = document.documentElement.clientWidth;
  const wide = Math.max(from.width, to.width);
  const left = Math.max(0, Math.min(em * 1.6, place.left - 1));
  const right = Math.max(0, Math.min(em * 3.2, page - place.left - wide - 1));
  const above = em * 1.1;
  const below = em * 0.35;
  const width = left + wide + right;
  const height = above + Math.max(from.height, to.height) + below;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  dpr = Math.min(dpr, Math.sqrt(1_400_000 / (width * height)));
  canvas.width = Math.ceil(width * dpr);
  canvas.height = Math.ceil(height * dpr);
  canvas.style.cssText = `left:${String(-left)}px;top:${String(-above)}px;width:${String(canvas.width / dpr)}px;height:${String(canvas.height / dpr)}px`;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const swap = (t: number): void => {
    old.style.opacity = String(1 - smoothstep(0.3, 0.7, t / LENGTH));
    word.style.opacity = String(smoothstep(0.3, 0.7, t / LENGTH));
  };
  if (!ctx) return { length: 0.6, draw: (t) => swap((t / 0.6) * LENGTH) };

  const style = getComputedStyle(layer);
  const read = (shot: Shot): Grains => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, left * dpr, above * dpr);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = "left";
    ctx.fillStyle = `rgb(${ink.join()})`;
    const top = shot.parts[0]?.y ?? 0;
    for (const { text, x, y } of runs(shot.parts)) {
      ctx.fillText(cased(text, style.textTransform), x, scene.base + y - top);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Only where the letters are: their overhang, and no more of the sky than that.
    const first = Math.max(0, Math.floor((above - em * 0.3) * dpr));
    const { data } = ctx.getImageData(0, first, canvas.width, canvas.height - first);
    let inked = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 24) inked++;
    const size = Math.max(1, Math.ceil(Math.sqrt(inked / MOST)));
    const kept: number[] = [];
    for (let y = 0; y * canvas.width * 4 < data.length; y += size) {
      for (let x = 0; x < canvas.width; x += size) {
        const i = (y * canvas.width + x) * 4;
        if (data[i + 3] > 24) kept.push(i);
      }
    }
    const count = kept.length;
    const grains: Grains = {
      count,
      size,
      x: new Float32Array(count),
      y: new Float32Array(count),
      a: new Float32Array(count),
      c: new Uint8Array(count * 3),
      own: new Float32Array(count * 4),
    };
    for (let i = 0; i < count * 4; i++) grains.own[i] = random();
    kept.forEach((i, k) => {
      grains.x[k] = (i / 4) % canvas.width;
      grains.y[k] = first + Math.floor(i / 4 / canvas.width);
      grains.a[k] = data[i + 3] / 255;
      for (let h = 0; h < 3; h++) grains.c[k * 3 + h] = data[i + h];
    });
    return grains;
  };
  const ink = colourOf(ctx, style.color);
  const sand = colourOf(ctx, style.getPropertyValue("--anwyn-words-sand").trim() || "#c2a068");
  const leaving = read(from);
  // The next word is read a frame or two later: both at once would take longer than a frame.
  let landing: Grains | null = null;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const out = image.data;
  const E = em * dpr;
  const way = rtl ? -1 : 1;
  const start = left * dpr;

  /** Grain `k` at x, y: `loose` turns it from the word's colour to its own, `own` says how light a grain it is. */
  const put = (
    { c, size }: Grains,
    k: number,
    x: number,
    y: number,
    alpha: number,
    loose: number,
    own: number,
  ): void => {
    if (alpha <= 0.01) return;
    const px = Math.round(x);
    const py = Math.round(y);
    const light = 0.72 + own * 0.5;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        if (px + i < 0 || px + i >= canvas.width || py + j < 0 || py + j >= canvas.height) continue;
        const at = ((py + j) * canvas.width + px + i) * 4;
        const a = alpha * 255;
        if (a <= out[at + 3]) continue;
        for (let h = 0; h < 3; h++) out[at + h] = c[k * 3 + h] + (sand[h] * light - c[k * 3 + h]) * loose;
        out[at + 3] = a;
      }
    }
  };
  const along = (x: number, w: number): number => {
    const at = clamp((x - start) / (w * dpr));
    return rtl ? 1 - at : at;
  };

  const blow = (t: number): void => {
    const { count, x, y, a, own } = leaving;
    for (let i = 0; i < count; i++) {
      const [p, q, r, s] = [own[i * 4], own[i * 4 + 1], own[i * 4 + 2], own[i * 4 + 3]];
      // Loosened in gusts: neighbouring grains go nearly together, and the upper ones first.
      const gust =
        Math.sin(x[i] * (7 / E) + y[i] * (3 / E)) * 0.05 + Math.sin(y[i] * (11 / E) - x[i] * (2 / E)) * 0.035;
      const since = t - (along(x[i], from.width) * SWEEP + gust + p * p * 0.24 + 0.06);
      if (since <= 0) {
        put(leaving, i, x[i], y[i], a[i], 0, q);
        continue;
      }
      const life = 0.45 + q * 0.6;
      const u = since / life;
      if (u >= 1) continue;
      const far = E * (1.2 + r * 3.4) * u ** 1.7;
      // Some fly, most hop: up, over, and down again a little further on.
      const hop =
        s > 0.72 ? -E * (0.35 + q * 0.75) * u ** 1.2 : -E * 0.42 * r * Math.sin(Math.min(1, u * 1.25) * Math.PI);
      const curl = Math.sin(x[i] * (4 / E) + since * 9 + y[i] * (5 / E)) * E * 0.09 * u;
      put(leaving, i, x[i] + way * far, y[i] + hop + curl, a[i] * (1 - u) ** 0.55, Math.min(1, u * 5), q);
    }
  };
  const settle = (grains: Grains, t: number): void => {
    const { count, x, y, a, own } = grains;
    const top = above * dpr;
    const tall = to.height * dpr;
    for (let i = 0; i < count; i++) {
      const [p, q, r, s] = [own[i * 4], own[i * 4 + 1], own[i * 4 + 2], own[i * 4 + 3]];
      // It heaps up: what lies lowest comes down first.
      const heap = clamp(1 - (y[i] - top) / tall);
      const at = LAND + along(x[i], to.width) * 0.34 + heap * 0.42 + p * 0.3;
      const fall = 0.34 + q * 0.3;
      const u = (t - at + fall) / fall;
      if (u <= 0) continue;
      if (u >= 1) {
        put(grains, i, x[i], y[i], a[i], 1 - smoothstep(0, 0.4 + q * 0.25, t - at), q);
        continue;
      }
      const rest = 1 - u;
      put(
        grains,
        i,
        x[i] - way * E * (0.35 + r * 1.5) * rest ** 1.25,
        y[i] - E * (0.3 + s * 0.9) * rest ** 1.6 + Math.sin(rest * 6 + r * 9) * E * 0.03 * rest,
        a[i] * smoothstep(0, 0.35, u),
        1,
        q,
      );
    }
  };

  return {
    length: LENGTH,
    draw(t) {
      // The real letters stand in for the grains at both ends, so nothing changes when they are taken up or let go.
      const last = smoothstep(LENGTH - 0.24, LENGTH, t);
      old.style.opacity = t < 0.02 ? "1" : "0";
      word.style.opacity = String(last);
      canvas.style.opacity = t < 0.02 ? "0" : String(1 - smoothstep(0.6, 1, last));
      out.fill(0);
      blow(t);
      if (t > 0.03) settle((landing ??= read(to)), t);
      ctx.putImageData(image, 0, 0);
    },
  };
};
