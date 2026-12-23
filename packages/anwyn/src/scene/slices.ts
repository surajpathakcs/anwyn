/** Slices this tall, in the page's own pixels, drawn at this scale. */
const TALL = 512;
const SCALE = 1.5;
/** A page taller than this keeps only the slices near the screen. */
const WHOLE = 12_000;

export interface Slices {
  /** Makes sure what the screen shows from `y` down is there. */
  show(y: number): void;
  dispose(): void;
}

/**
 * Draws a picture once into a column of canvases. A tall <img> is decoded again and again as it scrolls, which stops
 * the page for a moment each time. Null without a 2D context: then show the picture itself.
 */
export function sliceUp(
  shot: HTMLImageElement,
  into: HTMLElement,
  width: number,
  height: number,
  screen: number,
): Slices | null {
  if (!document.createElement("canvas").getContext("2d")) return null;
  const source = shot.naturalWidth / width;
  const scale = Math.min(SCALE, Math.max(1, source));
  const slices = Array.from({ length: Math.ceil(height / TALL) }, (_, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 0;
    canvas.style.top = `${i * TALL}px`;
    canvas.style.height = `${Math.min(TALL, height - i * TALL)}px`;
    into.append(canvas);
    return canvas;
  });
  const draw = (canvas: HTMLCanvasElement, i: number): void => {
    const top = i * TALL;
    const tall = Math.min(TALL, height - top);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.max(1, Math.round(tall * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(shot, 0, top * source, width * source, tall * source, 0, 0, canvas.width, canvas.height);
  };
  const whole = height <= WHOLE;
  if (whole) slices.forEach(draw);
  return {
    show(y) {
      if (whole) return;
      for (let i = 0; i < slices.length; i++) {
        const near = (i + 1) * TALL > y - screen && i * TALL < y + 2 * screen;
        const drawn = slices[i].width > 0;
        if (near && !drawn) draw(slices[i], i);
        else if (!near && drawn) slices[i].width = slices[i].height = 0;
      }
    },
    dispose() {
      for (const canvas of slices) {
        canvas.width = canvas.height = 0; // Safari holds on to the memory otherwise
        canvas.remove();
      }
    },
  };
}
