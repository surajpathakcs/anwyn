// Draws the hero as the browser lays it out: its colour, its picture, and its words where they are.
import { coverCrop } from "../internal/image";

/** Sets a pen to write as the heading is written. */
function dip(pen: CanvasRenderingContext2D, style: CSSStyleDeclaration): void {
  pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if (style.letterSpacing !== "normal") pen.letterSpacing = style.letterSpacing;
}

/**
 * Finds the size that makes the widest line's ink as wide as the hero. Letters carry a little space at their sides,
 * which shows at this size, so it's taken off where a line starts. Both are ratios, and hold when the hero is resized.
 */
export function fitWords(heading: HTMLElement): void {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return;
  const style = getComputedStyle(heading);
  const size = parseFloat(style.fontSize);
  dip(pen, style);
  pen.textAlign = "left";
  let widest = 0;
  for (const line of heading.querySelectorAll<HTMLElement>("[data-line]")) {
    const { width, actualBoundingBoxLeft: left, actualBoundingBoxRight: right } = pen.measureText(line.textContent);
    widest = Math.max(widest, left + right);
    const space = style.direction === "rtl" ? width - right : -left;
    line.style.marginInlineStart = `${(-space / size).toFixed(4)}em`;
  }
  if (widest) heading.style.setProperty("--anwyn-liquid-fit", (size / widest).toFixed(4));
}

/** Null if there's nothing to draw on. `scale` is device pixels to a CSS pixel. */
export function drawPicture(
  root: HTMLElement,
  heading: HTMLElement,
  image: HTMLImageElement | null,
  scale: number,
): HTMLCanvasElement | null {
  const box = root.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(root.clientWidth * scale);
  canvas.height = Math.round(root.clientHeight * scale);
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  pen.scale(scale, scale);
  pen.fillStyle = getComputedStyle(root).backgroundColor;
  pen.fillRect(0, 0, root.clientWidth, root.clientHeight);
  if (image?.naturalWidth) {
    const { sx, sy, sw, sh } = coverCrop(image.naturalWidth, image.naturalHeight, root.clientWidth, root.clientHeight);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, sx, sy, sw, sh, 0, 0, root.clientWidth, root.clientHeight);
  }

  const style = getComputedStyle(heading);
  dip(pen, style);
  pen.textAlign = "left";
  // The heading itself is see-through once this is drawn, so its colour comes from the variable.
  pen.fillStyle = style.getPropertyValue("--anwyn-liquid-ink");
  for (const line of heading.querySelectorAll("[data-line]")) {
    const { left, top } = line.getBoundingClientRect();
    const words = line.textContent;
    // An inline box starts where the font's ascent does.
    pen.fillText(words, left - box.left, top - box.top + pen.measureText(words).fontBoundingBoxAscent);
  }
  return canvas;
}
