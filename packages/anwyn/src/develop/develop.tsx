"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { clamp } from "../internal/math";
import { useColorScheme, useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { createTable, type Table } from "./engine";
import type { Remembered } from "./memory";
import { scatter } from "./scatter";
import type { DevelopProps, DevelopState } from "./types";

const DEFAULT_HINT =
  "Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back.";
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
