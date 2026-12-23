// The engine's life, loading each photo and cutting the result.

import { useEffect, useRef, useState, type RefObject } from "react";
import { warnOnce } from "../internal/dev";
import { whenImageReady } from "../internal/image";
import { prefersReducedMotion } from "../internal/media";
import { useLatest } from "../internal/ref";
import { cutOut } from "./cut";
import { createEngine, type Engine } from "./engine";
import { fly } from "./flight";
import type { CropProps } from "./types";

const READ =
  "Crop couldn't read this photo. From another site, it has to send Access-Control-Allow-Origin and you have to set crossOrigin.";

/** Counts the photos there have been, so that each gets an element of its own. */
function useCount(src: string | Blob): number {
  const [seen, setSeen] = useState({ src, count: 0 });
  if (seen.src !== src) setSeen({ src, count: seen.count + 1 });
  return seen.count;
}

type Cutting = Required<Pick<CropProps, "src" | "ratio" | "size" | "type" | "quality">> &
  Pick<CropProps, "onDone" | "into">;

export interface UseCropOptions extends Cutting {
  most: number;
  times: string;
  stage: RefObject<HTMLDivElement | null>;
  frame: RefObject<HTMLDivElement | null>;
  photo: RefObject<HTMLImageElement | null>;
  slider: RefObject<HTMLInputElement | null>;
}

export interface UseCrop {
  /** A new one for each photo, to key its element by. */
  count: number;
  state: "loading" | "ready" | "error";
  busy: boolean;
  zoomTo: (scale: number) => void;
  turn: () => void;
  done: () => Promise<void>;
}

export function useCrop({
  src,
  ratio,
  size,
  type,
  quality,
  onDone,
  into,
  most,
  times,
  stage,
  frame,
  photo,
  slider,
}: UseCropOptions): UseCrop {
  const count = useCount(src);
  const [loaded, setLoaded] = useState<{ count: number; ok: boolean }>();
  /** The photo whose cut is on its way. */
  const [working, setWorking] = useState<number>();
  const busy = working === count;
  const state = loaded?.count !== count ? "loading" : loaded.ok ? "ready" : "error";

  const engine = useRef<Engine>(null);
  /** The photo being cut, so that a second press does nothing and a late blob is dropped. */
  const cutting = useRef<number>(null);
  const latest = useLatest({ most, times, count, onDone, into });

  useEffect(() => {
    if (!stage.current || !frame.current) return;
    const made = createEngine({
      stage: stage.current,
      frame: frame.current,
      maxZoom: () => latest.current.most,
      onZoom: (scale) => show(slider, scale, latest.current.most, latest.current.times),
    });
    engine.current = made;
    return () => {
      made.dispose();
      engine.current = null;
      cutting.current = null;
    };
  }, [latest, stage, frame, slider]);

  useEffect(() => {
    const img = photo.current;
    if (!img) return;
    // A blob's address is made here, to be given back with the photo.
    const made = typeof src === "string" ? null : URL.createObjectURL(src);
    if (made !== null) img.setAttribute("src", made);
    const gone = new AbortController();
    cutting.current = null;
    whenImageReady(img, gone.signal).then(
      () => {
        if (gone.signal.aborted) return;
        engine.current?.load(img);
        setLoaded({ count, ok: true });
      },
      () => {
        if (!gone.signal.aborted) setLoaded({ count, ok: false });
      },
    );
    return () => {
      gone.abort();
      engine.current?.unload();
      if (made !== null) URL.revokeObjectURL(made);
    };
  }, [src, count, photo]);

  const done = async (): Promise<void> => {
    const img = photo.current;
    if (!img || state !== "ready" || cutting.current !== null) return;
    const area = engine.current?.area();
    if (!area) return;
    cutting.current = count;
    setWorking(count);
    const still = (): boolean => cutting.current === count && latest.current.count === count;
    let result: Blob;
    try {
      result = await cutOut(img, { area, size, ratio, type, quality });
    } catch {
      warnOnce("crop-read", READ);
      if (still()) {
        cutting.current = null;
        setWorking(undefined);
        setLoaded({ count, ok: false });
      }
      return;
    }
    if (!still()) return;
    cutting.current = null;
    setWorking(undefined);
    const target = latest.current.into?.current;
    if (target && frame.current && !prefersReducedMotion()) fly(result, frame.current, target);
    latest.current.onDone(result, area);
  };

  return {
    count,
    state,
    busy,
    zoomTo: (scale) => engine.current?.zoomTo(scale),
    turn: () => engine.current?.turn(),
    done,
  };
}

/** Written straight to the slider, so that a drag draws nothing again. */
function show(slider: RefObject<HTMLInputElement | null>, scale: number, most: number, times: string): void {
  const input = slider.current;
  if (!input) return;
  input.value = String(scale);
  input.setAttribute("aria-valuetext", `${String(Math.round(scale * 10) / 10)} ${times}`);
  input.style.setProperty("--anwyn-crop-at", String(most > 1 ? (scale - 1) / (most - 1) : 0));
}
