import { DESERTS, FORESTS, ICE, LAKES, LAND, PLATEAUS, RANGES } from "./world";
import { unpack, type Ring } from "./shape";

/** Fills rings on a flat map, the north at the top. */
function fill(ctx: CanvasRenderingContext2D, rings: readonly Ring[], colour: string): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const ring of rings) {
    ring.forEach(([lng, lat], i) => {
      const x = ((lng + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
  }
  // Rings that lie on each other are one ground, not a hole in it.
  ctx.fill("nonzero");
}
function sheet(width: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, width / 2);
  return ctx;
}

/** The outlines as two pictures, a colour channel for each kind of ground. Null without a 2D canvas. */
export function drawFlat(width: number): { land: HTMLCanvasElement; ground: HTMLCanvasElement } | null {
  const land = sheet(width);
  const ground = sheet(512);
  if (!land || !ground) return null;
  fill(land, unpack(LAND, 10), "#f00");
  // Lakes take the land away and leave nothing else.
  fill(land, unpack(LAKES, 10), "#000");
  land.globalCompositeOperation = "lighter";
  fill(land, unpack(ICE, 4), "#0f0");
  ground.globalCompositeOperation = "lighter";
  // One ring at a time would add up where ranges overlap; the shader only asks how much of each there is.
  fill(ground, unpack(RANGES, 2), "#f00");
  fill(ground, unpack(DESERTS, 2), "#0f0");
  fill(ground, unpack(FORESTS, 2), "#00f");
  // High plains go in the alpha, as what's cut out of it.
  ground.globalCompositeOperation = "destination-out";
  fill(ground, unpack(PLATEAUS, 2), "rgb(0 0 0 / 0.6)");
  return { land: land.canvas, ground: ground.canvas };
}
