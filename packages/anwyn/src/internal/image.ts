/** Resolves when the <img> has loaded and decoded; rejects if it fails to load or the signal aborts. */
export function whenImageReady(img: HTMLImageElement, signal: AbortSignal): Promise<void> {
  const decode = (): Promise<void> => img.decode().catch(() => undefined);
  if (img.complete) return img.naturalWidth > 0 ? decode() : Promise.reject(new Error("image failed to load"));
  return new Promise<void>((resolve, reject) => {
    img.addEventListener("load", () => void decode().then(resolve), { once: true, signal });
    img.addEventListener("error", () => reject(new Error("image failed to load")), { once: true, signal });
    signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  });
}

export interface Crop {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * The part of a source image that `object-fit: cover` shows in a box, with `object-position` focus
 * (0..1 each way, 0.5 centred). Same maths as CSS, so a canvas lines up with the <img> under it.
 */
export function coverCrop(srcW: number, srcH: number, dstW: number, dstH: number, focusX = 0.5, focusY = 0.5): Crop {
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const sw = dstW / scale;
  const sh = dstH / scale;
  return { sx: (srcW - sw) * focusX, sy: (srcH - sh) * focusY, sw, sh };
}

/**
 * Average colours of a cols × rows grid laid over the crop, as RGBA bytes, row by row. Draws the crop at
 * `supersample`× the grid size with high-quality smoothing, then box-averages each cell, so every cell is
 * a true average rather than one sampled pixel. Returns null when pixels can't be read (a cross-origin
 * image without CORS taints the canvas) or there is no 2D context.
 */
export function sampleGrid(
  img: CanvasImageSource,
  crop: Crop,
  cols: number,
  rows: number,
  supersample = 4,
): Uint8ClampedArray | null {
  const w = cols * supersample;
  const h = rows * supersample;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    return null; // SecurityError: tainted by a cross-origin image
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
  const out = new Uint8ClampedArray(cols * rows * 4);
  const n = supersample * supersample;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let R = 0;
      let G = 0;
      let B = 0;
      let A = 0;
      for (let y = 0; y < supersample; y++) {
        let p = ((r * supersample + y) * w + c * supersample) * 4;
        for (let x = 0; x < supersample; x++, p += 4) {
          R += data[p];
          G += data[p + 1];
          B += data[p + 2];
          A += data[p + 3];
        }
      }
      const o = (r * cols + c) * 4;
      out[o] = R / n;
      out[o + 1] = G / n;
      out[o + 2] = B / n;
      out[o + 3] = A / n;
    }
  }
  return out;
}

/**
 * The crop drawn into a new canvas of exactly width × height device pixels, high-quality smoothing.
 * For uploading as a WebGL texture. Null without a 2D context.
 */
export function drawCrop(img: CanvasImageSource, crop: Crop, width: number, height: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}
