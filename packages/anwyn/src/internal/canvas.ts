export const MAX_DPR = 2;
export const MAX_PIXELS = 4_000_000;

export interface CanvasSize {
  cssWidth: number;
  cssHeight: number;
  /** The ratio actually used: capped at MAX_DPR and lowered so width × height ≤ MAX_PIXELS. */
  dpr: number;
  width: number;
  height: number;
}

/** The device pixel ratio to draw at for a box of this size. */
export function fitDpr(cssWidth: number, cssHeight: number, maxDpr = MAX_DPR, maxPixels = MAX_PIXELS): number {
  const base = Math.min(window.devicePixelRatio || 1, maxDpr);
  const area = cssWidth * cssHeight * base * base;
  return area > maxPixels ? Math.sqrt(maxPixels / (cssWidth * cssHeight)) : base;
}

/**
 * Keeps a canvas's backing store matched to its CSS size and the screen's pixel ratio. Calls `onResize`
 * after every change (including a DPR change when the window moves to another screen), with zeros when
 * the canvas has no size. Sets canvas.width/height itself. Returns a function that stops watching.
 */
export function observeCanvasSize(
  canvas: HTMLCanvasElement,
  onResize: (size: CanvasSize) => void,
  options: { maxDpr?: number; maxPixels?: number } = {},
): () => void {
  let cssWidth = 0;
  let cssHeight = 0;
  const apply = (): void => {
    const dpr = cssWidth && cssHeight ? fitDpr(cssWidth, cssHeight, options.maxDpr, options.maxPixels) : 1;
    const width = Math.round(cssWidth * dpr);
    const height = Math.round(cssHeight * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    onResize({ cssWidth, cssHeight, dpr, width, height });
  };
  const ro = new ResizeObserver((entries) => {
    const box = entries.at(-1)?.contentRect;
    if (!box) return;
    cssWidth = box.width;
    cssHeight = box.height;
    apply();
  });
  ro.observe(canvas);

  let query: MediaQueryList | null = null;
  const watchDpr = (): void => {
    query?.removeEventListener("change", onDpr);
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", onDpr);
  };
  function onDpr(): void {
    watchDpr();
    apply();
  }
  watchDpr();

  return () => {
    ro.disconnect();
    query?.removeEventListener("change", onDpr);
  };
}
