import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { Dispersion } from "../internal/dispersion";
import { useDomId } from "../internal/dom-id";
import { lensMap } from "../internal/lens";
import { canBend } from "../internal/media";

/** A lens in three pieces, so that the bed can grow without cutting a new one: two ends, and a middle to stretch. */
interface Lens {
  /** The bed's thickness, and how long each end is (px). */
  thick: number;
  cap: number;
  middle: string;
  start: string;
  end: string;
}

function cut(thick: number, radius: number, upright: boolean): Lens {
  const rim = thick * 0.2;
  const cap = Math.ceil(Math.max(radius, rim));
  const long = cap * 2 + 1;
  const [width, height] = upright ? [thick, long] : [long, thick];
  const map = new ImageData(lensMap(width, height, radius, rim), width, height);
  const piece = (from: number, length: number): string => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = upright ? [thick, length] : [length, thick];
    canvas.getContext("2d")?.putImageData(map, upright ? 0 : -from, upright ? -from : 0);
    return canvas.toDataURL();
  };
  return { thick, cap, start: piece(0, cap), middle: piece(cap, 1), end: piece(cap + 1, cap) };
}

/** The dock's bed: a pane of frosted glass. Where the browser can, its rim bends what is behind it. */
export function Glass({ upright }: { upright: boolean }): ReactElement {
  const id = useDomId("anwyn-dock-lens");
  const bed = useRef<HTMLSpanElement>(null);
  const filter = useRef<SVGFilterElement>(null);
  const [lens, setLens] = useState<Lens | null>(null);

  useEffect(() => {
    const el = bed.current;
    if (!el || !canBend()) return;
    const watcher = new ResizeObserver(() => {
      const thick = Math.round(upright ? el.offsetWidth : el.offsetHeight);
      if (thick > 0)
        setLens((was) =>
          was?.thick === thick ? was : cut(thick, parseFloat(getComputedStyle(el).borderTopLeftRadius), upright),
        );
    });
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      setLens(null);
    };
  }, [upright]);

  // The bed's length changes every frame while it swells, so its pieces are put in place without React.
  useLayoutEffect(() => {
    const el = bed.current;
    if (!el || !lens) return;
    const fit = (): void => {
      const long = upright ? el.offsetHeight : el.offsetWidth;
      const [middle, start, end] = filter.current?.querySelectorAll("feImage") ?? [];
      const put = (piece: Element | undefined, from: number, length: number): void => {
        piece?.setAttribute(upright ? "y" : "x", String(from));
        piece?.setAttribute(upright ? "height" : "width", String(length));
      };
      filter.current?.setAttribute(upright ? "height" : "width", String(long));
      put(middle, 0, long);
      put(start, 0, lens.cap);
      put(end, long - lens.cap, lens.cap);
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [lens, upright]);

  const still = upright ? { x: 0, width: lens?.thick } : { y: 0, height: lens?.thick };
  return (
    <>
      {lens ? (
        <svg className="anwyn-dock-lens" aria-hidden="true" focusable="false">
          <filter
            ref={filter}
            id={id}
            {...still}
            {...(upright ? { y: 0 } : { x: 0 })}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={lens.middle} {...still} preserveAspectRatio="none" result="middle" />
            <feImage href={lens.start} {...still} preserveAspectRatio="none" result="start" />
            <feImage href={lens.end} {...still} preserveAspectRatio="none" result="end" />
            <feMerge result="map">
              <feMergeNode in="middle" />
              <feMergeNode in="start" />
              <feMergeNode in="end" />
            </feMerge>
            <Dispersion reach={lens.thick * 0.5} />
          </filter>
        </svg>
      ) : null}
      <span
        ref={bed}
        className="anwyn-dock-bed"
        aria-hidden="true"
        data-anwyn-bends={lens ? "" : undefined}
        style={lens ? ({ "--anwyn-dock-lens": `url(#${id})` } as CSSProperties) : undefined}
      />
    </>
  );
}
