// Draws the frame's part of the photo into a file.

import type { CropArea } from "./types";

/** No canvas on the way down is wider or taller than this: some phones give up. */
const MOST = 4096;

const canvasOf = (width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no 2d canvas");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  return [canvas, context];
};

export interface CutOptions {
  area: CropArea;
  size: number;
  ratio: number;
  type: string;
  quality: number;
}

/** Throws, or rejects, if the photo's pixels may not be read. */
export async function cutOut(img: HTMLImageElement, { area, size, ratio, type, quality }: CutOptions): Promise<Blob> {
  const width = Math.max(1, Math.round(Math.min(size, area.width)));
  const height = Math.max(1, Math.round(width / ratio));
  // Shrinking by much at once loses detail, so it comes down by halves.
  let times = 1;
  while (width * times * 2 <= area.width && Math.max(width, height) * times * 2 <= MOST) times *= 2;

  const [first, context] = canvasOf(width * times, height * times);
  if (type === "image/jpeg") {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, first.width, first.height);
  }
  const { naturalWidth: w, naturalHeight: h } = img;
  const across = area.turn % 180 === 0;
  context.scale(first.width / area.width, first.height / area.height);
  context.translate((across ? w : h) / 2 - area.x, (across ? h : w) / 2 - area.y);
  context.rotate((area.turn * Math.PI) / 180);
  context.drawImage(img, -w / 2, -h / 2, w, h);

  let canvas = first;
  while (times > 1) {
    times /= 2;
    const [next, to] = canvasOf(width * times, height * times);
    to.drawImage(canvas, 0, 0, next.width, next.height);
    canvas.width = 0;
    canvas = next;
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        if (blob) resolve(blob);
        else reject(new Error("the canvas gave nothing back"));
      },
      type,
      quality,
    );
  });
}
