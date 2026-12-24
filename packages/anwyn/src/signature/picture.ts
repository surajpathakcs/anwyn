// What needs a canvas: how wide a typed name is, and a signature as a picture.

import { clamp } from "../internal/math";
import { EXPORT_INK } from "./colours";
import { escapeXml, TYPE_SIZE, type Drawing } from "./drawing";

export function textWidth(text: string, font: string): number {
  const context = document.createElement("canvas").getContext("2d");
  // Without a canvas, a fair guess for a hand.
  if (!context) return text.length * TYPE_SIZE * 0.55;
  context.font = `${TYPE_SIZE}px ${font}`;
  return context.measureText(text).width;
}

export async function pictureOf(
  { svg, width, height }: Drawing,
  { width: asked = 1000, type = "image/png", colour = EXPORT_INK } = {},
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(clamp(asked, 16, 4096));
  canvas.height = Math.max(1, Math.round((canvas.width * height) / width));
  const context = canvas.getContext("2d");
  if (!context) return null;
  const sized = svg.replace(
    "<svg ",
    `<svg width="${canvas.width}" height="${canvas.height}" color="${escapeXml(colour)}" `,
  );
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  await img.decode();
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, type));
}
