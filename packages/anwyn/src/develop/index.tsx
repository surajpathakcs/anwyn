"use client";

import { useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { clamp } from "../internal/math";
import { useColorScheme, useReducedMotion, type Theme } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { createTable, type DevelopState, type Remembered, type Table } from "./engine";
import { scatter } from "./scatter";

/** One photo on the table. */
export interface DevelopPhoto {
  /** The picture. Any URL an <img> can load (no CORS needed). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if the caption says it all. */
  alt: string;
  /** Written on the white strip under the picture. Keep it short: one or two lines. */
  caption?: string;
  /** A stable identity, so adding or reordering photos keeps each one's place and development. Default: `src`. */
  id?: string;
  /** Passed to the <img>. */
  srcSet?: string;
  /** Passed to the <img>. Default "(max-width: 640px) 45vw, 14rem". */
  sizes?: string;
  /** Which part of the picture stays in the square window, as [x, y] from 0 to 1 (like object-position). Default [0.5, 0.5]. */
  focus?: readonly [number, number];
}

/** Words read to screen-reader users. Override them to translate. */
export interface DevelopLabels {
  /** Read after each photo's name. Default "Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back." */
  hint?: string;
  /** Announced when a photo is picked up with the keyboard. Default (name) => `Picked up ${name}.` */
  pickedUp?: (name: string) => string;
  /** Announced when it's put down. Default (name) => `Put down ${name}.` */
  putDown?: (name: string) => string;
  /** Announced when Escape puts it back. Default (name) => `Put ${name} back.` */
  putBack?: (name: string) => string;
  /** Name for a photo with no alt and no caption. Default (index, count) => `Photo ${index + 1} of ${count}`. */
  untitled?: (index: number, count: number) => string;
}

export interface DevelopProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The photos, in reading order. Each develops when it comes into view, one after another. */
  photos: readonly DevelopPhoto[];
  /** How long one photo takes to develop, in milliseconds, 0 to 60000. 0 shows them developed. Default 8000. */
  duration?: number;
  /** Changes how the photos are strewn (their small offsets and tilts). Same seed, same table. Default 1. */
  seed?: number;
  /** What a drag on a photo does on touch screens. "scroll": vertical swipes scroll the page; a sideways drag or a long press picks the photo up. "drag": any drag on a photo picks it up (the page doesn't scroll from swipes that start on a photo). Default "scroll". */
  touch?: "scroll" | "drag";
  /** Which palette the photo paper and shadows use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Screen-reader words. Each one you leave out keeps its default. */
  labels?: DevelopLabels;
}

const DEFAULT_HINT = "Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back.";
const DEFAULT_SIZES = "(max-width: 640px) 45vw, 14rem";
const pickedUp = (name: string): string => `Picked up ${name}.`;
const putDown = (name: string): string => `Put down ${name}.`;
const putBack = (name: string): string => `Put ${name} back.`;
const untitled = (index: number, count: number): string => `Photo ${index + 1} of ${count}`;
const pos = (v: number): number => Math.round(clamp(Number.isFinite(v) ? v : 0.5) * 10000) / 100;

/** Instant photos on a table that develop as they come into view. Pick one up and toss it. */
export function Develop({
  photos,
  duration = 8000,
  seed = 1,
  touch = "scroll",
  theme = "auto",
  labels,
  className,
  style,
  ref,
  ...rest
}: DevelopProps): ReactElement {
  const uid = useDomId("anwyn-develop");
  const still = useReducedMotion();
  const scheme = useColorScheme(theme);
  const ms = Number.isFinite(duration) ? clamp(duration, 0, 60000) : 8000;
  const seedValue = Number.isFinite(seed) ? seed : 1;
  const n = photos.length;

  const keys = useMemo(() => {
    const seen = new Set<string>();
    return photos.map((photo, i) => {
      let id = photo.id ?? photo.src;
      if (seen.has(id)) {
        warnOnce("develop-id", `Develop: two photos share the id "${id}"; give each photo a unique id.`);
        id = `${id}#${i}`;
      }
      seen.add(id);
      return id;
    });
  }, [photos]);
  const jitters = useMemo(() => keys.map((key) => scatter(seedValue, key)), [keys, seedValue]);
  const photoKeys = keys.join("\n");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef<HTMLSpanElement | null>(null);
  const tableRef = useRef<Table | null>(null);
  const memory = useRef(new Map<string, Remembered>());
  const merged = useMergedRefs(ref, rootRef);
  const latestLabels = useLatest(labels);
  const latestPhotos = useLatest(photos);
  const latestJitters = useLatest(jitters);
  const latestKeys = useLatest(keys);
  const [state, setState] = useState<DevelopState>(ms === 0 || n === 0 ? "developed" : "latent");

  useEffect(() => {
    const root = rootRef.current;
    const live = liveRef.current;
    if (!root || !live) return;
    const nameOf = (i: number): string => {
      const photo = latestPhotos.current[i];
      if (photo.caption) return photo.caption;
      if (photo.alt) return photo.alt;
      return (latestLabels.current?.untitled ?? untitled)(i, latestPhotos.current.length);
    };
    const table = createTable({
      root,
      live,
      keys: latestKeys.current,
      jitters: latestJitters.current,
      uid,
      duration: ms,
      still,
      memory: memory.current,
      say(kind, i) {
        const l = latestLabels.current;
        const name = nameOf(i);
        if (kind === "pickedUp") return (l?.pickedUp ?? pickedUp)(name);
        if (kind === "putDown") return (l?.putDown ?? putDown)(name);
        return (l?.putBack ?? putBack)(name);
      },
      onState: setState,
    });
    tableRef.current = table;
    return () => {
      table.dispose();
      tableRef.current = null;
    };
  }, [photoKeys, seedValue, ms, still, uid, latestLabels, latestPhotos, latestJitters, latestKeys]);

  useEffect(() => {
    tableRef.current?.refreshColours();
  }, [scheme]);

  const hint = labels?.hint ?? DEFAULT_HINT;
  const untitledName = labels?.untitled ?? untitled;

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-develop", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={state}
      data-anwyn-touch={touch}
      style={style}
    >
      <ul className="anwyn-develop-table" role="list">
        {photos.map((photo, i) => {
          const jitter = jitters[i];
          const focus = photo.focus ?? [0.5, 0.5];
          const nameless = photo.alt === "" && !photo.caption;
          return (
            <li
              key={keys[i]}
              className="anwyn-develop-slot"
              style={
                {
                  "--anwyn-develop-jx": `${jitter.jx}%`,
                  "--anwyn-develop-jy": `${jitter.jy}%`,
                  "--anwyn-develop-r": `${jitter.rot}deg`,
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="anwyn-develop-photo"
                data-anwyn-index={i}
                data-anwyn-film={ms === 0 ? "developed" : "latent"}
                aria-pressed="false"
                aria-describedby={`${uid}-hint`}
                aria-label={nameless ? untitledName(i, n) : undefined}
              >
                <span className="anwyn-develop-window">
                  <img
                    className="anwyn-develop-img"
                    src={photo.src}
                    alt={photo.alt}
                    srcSet={photo.srcSet}
                    sizes={photo.sizes ?? DEFAULT_SIZES}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={{ objectPosition: `${pos(focus[0])}% ${pos(focus[1])}%` }}
                  />
                </span>
                <span className="anwyn-develop-caption">
                  {photo.caption ? <span className="anwyn-develop-caption-text">{photo.caption}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <span id={`${uid}-hint`} style={srOnly}>
        {hint}
      </span>
      <span ref={liveRef} aria-live="polite" style={srOnly} />
      <svg className="anwyn-develop-defs" aria-hidden="true" focusable="false" width="0" height="0">
        {photos.map((_, i) => (
          <filter key={keys[i]} id={`${uid}-f${i}`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
            <feComponentTransfer>
              <feFuncR type="gamma" amplitude="0" exponent="2.2" offset="0" />
              <feFuncG type="gamma" amplitude="0" exponent="2.2" offset="0" />
              <feFuncB type="gamma" amplitude="0" exponent="2.2" offset="0" />
            </feComponentTransfer>
          </filter>
        ))}
      </svg>
    </div>
  );
}
