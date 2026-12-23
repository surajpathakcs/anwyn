import { useEffect, useState, type RefObject } from "react";
import { lensMap } from "./lens";

export interface Lens {
  width: number;
  height: number;
  /** The lens's map, as an image address. */
  href: string;
}

/** Only Chromium bends a backdrop with an svg filter. The others say they can, and then show no glass at all. */
const canBend = (): boolean => "userAgentData" in navigator;

/** A lens cut to the element's size, and cut again when that changes. Null where it can't be used. */
export function useLens(target: RefObject<HTMLElement | null>): Lens | null {
  const [lens, setLens] = useState<Lens | null>(null);
  useEffect(() => {
    const el = target.current;
    if (!el || !canBend()) return;
    const watcher = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = el;
      const canvas = document.createElement("canvas");
      const pen = canvas.getContext("2d");
      if (!width || !height || !pen) return;
      canvas.width = width;
      canvas.height = height;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius);
      pen.putImageData(new ImageData(lensMap(width, height, radius, height * 0.36), width, height), 0, 0);
      setLens({ width, height, href: canvas.toDataURL() });
    });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [target]);
  return lens;
}
