// The word is a layer of sand. A wind takes it from its first letter on; what it carries comes down as the next word.
import { clamp, smoothstep } from "../../internal/math";
import type { Effect, Part, Shot } from "../scene";
import { copyOf } from "../scene";

const LENGTH = 2.5;
/** When the wind has reached the end of the word, and when the first grains land. */
const SWEEP = 0.62;
const LAND = 0.78;
const MOST = 20_000;

interface Grains {
  count: number;
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  /** Four numbers of its own for each grain, from 0 to 1. */
  own: Float32Array;
}

/** Runs of letters on one line, so that they keep their kerning when drawn. */
function runs(parts: readonly Part[]): { text: string; x: number; y: number }[] {
  const out: { text: string; x: number; y: number }[] = [];
  let open = false;
  for (const { text, x, y } of parts) {
    const last = out.at(-1);
    if (!text.trim()) open = false;
    else if (open && last && Math.abs(last.y - y) < 2) {
      last.text += text;
      last.x = Math.min(last.x, x);
    } else {
      out.push({ text, x, y });
      open = true;
    }
  }
  return out;
}

function cased(text: string, transform: string): string {
  return transform === "uppercase" ? text.toUpperCase() : transform === "lowercase" ? text.toLowerCase() : text;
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
  let size = 1;
  const read = (shot: Shot): Grains => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, left * dpr, above * dpr);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = "left";
    ctx.fillStyle = "#000";
    const top = shot.parts[0]?.y ?? 0;
    for (const { text, x, y } of runs(shot.parts)) {
      ctx.fillText(cased(text, style.textTransform), x, scene.base + y - top);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const found: number[] = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 24) found.push(i);
    size = Math.max(size, Math.ceil(Math.sqrt(found.length / MOST)));
    const kept = found.filter((i) => {
      const p = (i - 3) / 4;
      return size === 1 || ((p % canvas.width) % size === 0 && Math.floor(p / canvas.width) % size === 0);
    });
    const grains: Grains = {
      count: kept.length,
      x: new Float32Array(kept.length),
      y: new Float32Array(kept.length),
      a: new Float32Array(kept.length),
      own: Float32Array.from({ length: kept.length * 4 }, random),
    };
    kept.forEach((i, k) => {
      const p = (i - 3) / 4;
      grains.x[k] = p % canvas.width;
      grains.y[k] = Math.floor(p / canvas.width);
      grains.a[k] = data[i] / 255;
    });
    return grains;
  };
  const leaving = read(from);
  const landing = read(to);
  const image = ctx.createImageData(canvas.width, canvas.height);
  const out = image.data;
  const ink = colourOf(ctx, style.color);
  const sand = colourOf(ctx, style.getPropertyValue("--anwyn-words-sand").trim() || "#c2a068");
  const E = em * dpr;
  const way = rtl ? -1 : 1;
  const start = left * dpr;

  /** One grain at x, y: `loose` turns it from the word's colour to its own, `own` says how light a grain it is. */
  const put = (x: number, y: number, alpha: number, loose: number, own: number): void => {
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
        for (let c = 0; c < 3; c++) out[at + c] = ink[c] + (sand[c] * light - ink[c]) * loose;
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
        put(x[i], y[i], a[i], 0, q);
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
      put(x[i] + way * far, y[i] + hop + curl, a[i] * (1 - u) ** 0.55, Math.min(1, u * 5), q);
    }
  };
  const settle = (t: number): void => {
    const { count, x, y, a, own } = landing;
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
        put(x[i], y[i], a[i], 1 - smoothstep(0, 0.4 + q * 0.25, t - at), q);
        continue;
      }
      const rest = 1 - u;
      put(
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
      settle(t);
      ctx.putImageData(image, 0, 0);
    },
  };
};

function colourOf(ctx: CanvasRenderingContext2D, colour: string): [number, number, number] {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  ctx.clearRect(0, 0, 1, 1);
  return [r, g, b];
}
