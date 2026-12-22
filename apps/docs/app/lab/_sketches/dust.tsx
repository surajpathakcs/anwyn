"use client";

import { useEffect, useRef } from "react";

const W = 360;
const H = 440;

/**
 * Sketch: a photo made of small squares. The pointer blows them aside like dust and they drift
 * home; a click scatters the whole picture and it gathers again.
 */
export function Dust({ src, cell = 5 }: { src: string; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let n = 0;
    let hx = new Float32Array(0), hy = hx, px = hx, py = hx, vx = hx, vy = hx;
    let colour: string[] = [];
    let raf = 0;
    let gone = false;
    const p = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, on: false };

    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (gone) return;
      const cols = Math.floor(W / cell);
      const rows = Math.floor(H / cell);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d")!;
      // Cover-crop the photo into the grid.
      const s = Math.max(cols / img.width, rows / img.height);
      o.drawImage(img, (cols - img.width * s) / 2, (rows - img.height * s) / 2, img.width * s, img.height * s);
      const data = o.getImageData(0, 0, cols, rows).data;
      n = cols * rows;
      hx = new Float32Array(n); hy = new Float32Array(n);
      px = new Float32Array(n); py = new Float32Array(n);
      vx = new Float32Array(n); vy = new Float32Array(n);
      colour = new Array(n);
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = (i / cols) | 0;
        hx[i] = c * cell;
        hy[i] = r * cell;
        colour[i] = `rgb(${data[i * 4]},${data[i * 4 + 1]},${data[i * 4 + 2]})`;
      }
      if (still) {
        px.set(hx); py.set(hy);
        draw();
      } else scatter(true);
    };

    // Throw every square out; with `fromNothing` they start as a loose cloud and gather in.
    function scatter(fromNothing = false) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 40 + Math.random() * 160;
        if (fromNothing) {
          px[i] = hx[i] + Math.cos(a) * d;
          py[i] = hy[i] + Math.sin(a) * d;
          vx[i] = vy[i] = 0;
        } else {
          vx[i] += Math.cos(a) * d * 0.09;
          vy[i] += Math.sin(a) * d * 0.09 - 2;
        }
      }
      wake();
    }

    function draw() {
      ctx!.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        const dx = px[i] - hx[i], dy = py[i] - hy[i];
        const away = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 90);
        const size = (cell - 0.6) * (1 - away * 0.55);
        ctx!.globalAlpha = 1 - away * 0.6;
        ctx!.fillStyle = colour[i];
        ctx!.fillRect(px[i], py[i], size, size);
      }
      ctx!.globalAlpha = 1;
    }

    function step() {
      raf = 0;
      const R = 70, R2 = R * R;
      const mvx = p.x - p.lx, mvy = p.y - p.ly;
      p.lx = p.x; p.ly = p.y;
      let moving = false;
      for (let i = 0; i < n; i++) {
        if (p.on) {
          const dx = px[i] - p.x, dy = py[i] - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 1;
            const f = 1 - d / R;
            vx[i] += (dx / d) * f * 2.2 + mvx * f * 0.25;
            vy[i] += (dy / d) * f * 2.2 + mvy * f * 0.25;
          }
        }
        // A soft spring home, and air that slows them.
        vx[i] = (vx[i] + (hx[i] - px[i]) * 0.014) * 0.9;
        vy[i] = (vy[i] + (hy[i] - py[i]) * 0.014) * 0.9;
        px[i] += vx[i];
        py[i] += vy[i];
        if (!moving && (Math.abs(vx[i]) > 0.02 || Math.abs(vy[i]) > 0.02 || Math.abs(hx[i] - px[i]) > 0.3)) moving = true;
      }
      draw();
      if (moving || p.on) raf = requestAnimationFrame(step);
    }
    function wake() {
      if (!raf && !still) raf = requestAnimationFrame(step);
    }

    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const move = (e: PointerEvent) => {
      const q = at(e);
      if (!p.on) { p.lx = q.x; p.ly = q.y; }
      p.x = q.x; p.y = q.y; p.on = true;
      wake();
    };
    const leave = () => { p.on = false; };
    const click = () => scatter();
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", click);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click);
    };
  }, [src, cell]);

  return <canvas ref={ref} role="img" aria-label="A photograph made of small squares" style={{ width: W, height: H, maxWidth: "100%", touchAction: "pan-y", cursor: "crosshair" }} />;
}
