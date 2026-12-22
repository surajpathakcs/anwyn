"use client";

import { useEffect, useRef } from "react";

const W = 360;
const H = 440;
const S = 2; // the water is simulated at half resolution

/**
 * Sketch: a photo under still water. Moving over it trails ripples that bend the picture, a
 * click drops a stone, and now and then something small touches the surface by itself.
 */
export function Pond({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;
    canvas.width = W;
    canvas.height = H;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sw = W / S, sh = H / S;
    let cur = new Float32Array(sw * sh);
    let prev = new Float32Array(sw * sh);
    let source: Uint8ClampedArray | null = null;
    const out = ctx.createImageData(W, H);
    let raf = 0, visible = false, gone = false, nextDrop = 0;

    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (gone) return;
      const s = Math.max(W / img.width, H / img.height);
      ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      source = ctx.getImageData(0, 0, W, H).data;
      out.data.set(source);
      wake();
    };

    function drop(x: number, y: number, r: number, depth: number) {
      const cx = (x / S) | 0, cy = (y / S) | 0;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const d = Math.sqrt(i * i + j * j);
          if (d > r) continue;
          const X = cx + i, Y = cy + j;
          if (X < 1 || Y < 1 || X >= sw - 1 || Y >= sh - 1) continue;
          cur[Y * sw + X] -= depth * (Math.cos((d / r) * Math.PI) + 1) * 0.5;
        }
      wake();
    }

    function step(t: number) {
      raf = 0;
      if (!source) return;
      // Something small lands on the water every couple of seconds.
      if (t > nextDrop) {
        drop(30 + Math.random() * (W - 60), 30 + Math.random() * (H - 60), 2, 90);
        nextDrop = t + 1600 + Math.random() * 2600;
      }
      // Waves spread to the neighbours and slowly die away.
      for (let y = 1; y < sh - 1; y++)
        for (let x = 1; x < sw - 1; x++) {
          const i = y * sw + x;
          const v = ((cur[i - 1] + cur[i + 1] + cur[i - sw] + cur[i + sw]) * 0.5 - prev[i]) * 0.982;
          prev[i] = v;
        }
      const t2 = cur; cur = prev; prev = t2;

      // Each pixel looks through the slope of the water above it; slopes facing the light shine.
      const o = out.data, src2 = source;
      for (let y = 0; y < H; y++) {
        const sy = Math.min(sh - 2, Math.max(1, (y / S) | 0));
        for (let x = 0; x < W; x++) {
          const sx = Math.min(sw - 2, Math.max(1, (x / S) | 0));
          const i = sy * sw + sx;
          const gx = cur[i - 1] - cur[i + 1];
          const gy = cur[i - sw] - cur[i + sw];
          let ox = x + gx * 0.6, oy = y + gy * 0.6;
          ox = ox < 0 ? 0 : ox > W - 1 ? W - 1 : ox;
          oy = oy < 0 ? 0 : oy > H - 1 ? H - 1 : oy;
          const si = ((oy | 0) * W + (ox | 0)) * 4;
          const di = (y * W + x) * 4;
          const light = (gx - gy) * 0.8;
          o[di] = src2[si] + light;
          o[di + 1] = src2[si + 1] + light;
          o[di + 2] = src2[si + 2] + light;
          o[di + 3] = 255;
        }
      }
      ctx!.putImageData(out, 0, 0);
      if (visible) raf = requestAnimationFrame(step);
    }
    function wake() {
      if (!raf && visible && !still) raf = requestAnimationFrame(step);
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(canvas);

    let last = { x: -1, y: -1 };
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const move = (e: PointerEvent) => {
      const q = at(e);
      const speed = last.x < 0 ? 0 : Math.hypot(q.x - last.x, q.y - last.y);
      last = q;
      if (speed > 1) drop(q.x, q.y, 3, Math.min(60, 12 + speed * 3));
    };
    const leave = () => { last = { x: -1, y: -1 }; };
    const click = (e: PointerEvent) => { const q = at(e); drop(q.x, q.y, 7, 380); };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", click as EventListener);
    return () => {
      gone = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click as EventListener);
    };
  }, [src]);

  return <canvas ref={ref} role="img" aria-label="A photograph under water" style={{ width: W, height: H, maxWidth: "100%", touchAction: "pan-y", cursor: "pointer" }} />;
}
