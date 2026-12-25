"use client";

import { useEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useReducedMotion } from "../internal/media";
import { useLatest } from "../internal/ref";
import { runGlobe, type World } from "./engine";
import { axes, face, lightAt, middle, pairs, sunAt, toVec, type Facing } from "./sphere";
import { PlaceList, Routes } from "./place-list";
import { stillPicture } from "./still";
import type { GlobeLight, GlobePlace, GlobeProps } from "./types";
import { useKeptFocus } from "./use-kept-focus";
import { KEYS, WORDS } from "./words";

const NONE: readonly never[] = [];
const same = (a: readonly unknown[] | null, b: readonly unknown[]): boolean => a?.join() === b.join();

/** A small world in the light it has right now. Turn it with a finger, and press a place to bring it round. */
export function Globe(props: GlobeProps): ReactElement {
  const {
    label,
    places = NONE,
    routes = NONE,
    selected,
    defaultSelected = null,
    onSelectedChange,
    sun = "now",
    turn = false,
    labels,
    theme = "auto",
    className,
    onKeyDown,
    ref,
    ...rest
  } = props;
  const words = { ...WORDS, ...labels };
  const [own, setOwn] = useState(defaultSelected);
  const chosenId = selected === undefined ? own : selected;
  const chosen = places.findIndex(({ id }) => id === chosenId);
  const lines = useMemo(() => pairs(places, routes), [places, routes]);
  const dated = sun instanceof Date ? sun.getTime() : sun;
  const undated = Number.isNaN(dated);
  const moment = undated ? "now" : dated;
  // The way it faces to begin with, and the light it's sent with: a server can't know what time it is when it's seen.
  const [begin] = useState(() => {
    const facing = places[chosen] ? face(...places[chosen].at) : middle(places.map(({ at }) => at));
    const light = typeof moment === "number" ? sunAt(moment) : null;
    return { facing, still: stillPicture(axes(facing), light && toVec(light.lat, light.lng)) };
  });
  const [facing, setFacing] = useState(begin.facing);
  const [lights, setLights] = useState<GlobeLight[] | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const world = useRef<World | null>(null);
  const facingRef = useRef<Facing>(begin.facing);
  const calm = useReducedMotion();
  const kept = useKeptFocus(stageRef, listRef, tagsRef);

  const choose = (next: string | null): void => {
    if (next === chosenId) return;
    if (selected === undefined) setOwn(next);
    onSelectedChange?.(next);
  };
  const now = useLatest({ places, choose, chosenId, moment, turn });

  useEffect(() => {
    const stage = stageRef.current;
    const tags = tagsRef.current;
    if (!stage || !tags) return;
    const [ball, pins] = stage.children as unknown as [HTMLElement, HTMLElement];
    const [, canvas, routeLines] = ball.children as unknown as [Element, HTMLCanvasElement, SVGSVGElement];
    const run = runGlobe({
      stage,
      ball,
      canvas,
      routes: routeLines,
      pins,
      tags,
      start: facingRef.current,
      calm,
      sun: now.current.moment,
      turn: now.current.turn,
      onPress(i) {
        const pressed = i < 0 ? null : now.current.places[i].id;
        now.current.choose(pressed === now.current.chosenId ? null : pressed);
      },
      onSun(at) {
        const next = at ? now.current.places.map((p) => lightAt(toVec(...p.at), at)) : [];
        setLights((had) => (same(had, next) ? had : next));
      },
      onFacing(next) {
        facingRef.current = next;
        setFacing(next);
      },
    });
    world.current = run;
    return () => {
      world.current = null;
      run.dispose();
    };
  }, [calm, now]);

  // After the engine's own effect on the first run, and before the next frame on the others.
  const at = JSON.stringify(places.map((p) => p.at));
  useEffect(() => {
    world.current?.places(
      now.current.places.map((p) => p.at),
      lines,
      chosen,
    );
  }, [at, lines, chosen, calm, now]);
  useEffect(() => world.current?.light(moment), [moment, at]);
  useEffect(() => world.current?.turn(turn), [turn]);
  useEffect(() => {
    if (undated) warnOnce("globe-sun", "Globe: `sun` is an invalid date. The world has the light it has now.");
  }, [undated]);

  const goal = places[chosen] as GlobePlace | undefined;
  const [lat, lng] = goal?.at ?? [];
  const settled = useRef(false);
  useEffect(() => {
    // It began facing the place chosen at the start.
    if (settled.current && lat !== undefined && lng !== undefined) world.current?.to(face(lat, lng));
    settled.current = true;
  }, [chosenId, lat, lng]);

  const keyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || chosen < 0) return;
    event.preventDefault();
    choose(null);
  };
  const turnBy = (event: KeyboardEvent): void => {
    const by = KEYS[event.key] as readonly [number, number] | undefined;
    if (!by || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    world.current?.by(...by);
  };
  const reached = (event: FocusEvent): void => {
    world.current?.turn(false);
    // What's read or pressed on the world has to be on this side of it.
    if (goal && tagsRef.current?.contains(event.target)) world.current?.to(face(...goal.at));
  };

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      ref={ref}
      className={cx("anwyn-globe", className)}
      data-anwyn-theme={theme}
      onKeyDown={keyDown}
      onFocus={(event) => {
        rest.onFocus?.(event);
        kept.onFocus(event);
        reached(event);
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        kept.onBlur(event);
      }}
    >
      <div ref={stageRef} className="anwyn-globe-stage">
        <div
          className="anwyn-globe-ball"
          role="slider"
          tabIndex={0}
          aria-label={words.turn}
          aria-valuemin={-180}
          aria-valuemax={180}
          aria-valuenow={Math.round(facing.lng)}
          aria-valuetext={words.facing(Math.round(facing.lat), Math.round(facing.lng))}
          onKeyDown={turnBy}
        >
          {/* Another machine's mathematics may differ in the last place. */}
          <img className="anwyn-globe-still" src={begin.still} alt="" draggable={false} suppressHydrationWarning />
          <canvas className="anwyn-globe-canvas" aria-hidden="true" />
          <svg className="anwyn-globe-routes" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true" focusable="false">
            <path data-anwyn-line="ground" />
            <path data-anwyn-line="case" />
            <path data-anwyn-line="quiet" />
            <path data-anwyn-line="air" />
          </svg>
        </div>
        <div className="anwyn-globe-pins" aria-hidden="true">
          {places.map((place, i) => (
            <i key={place.id} data-anwyn-chosen={i === chosen || undefined} />
          ))}
        </div>
      </div>
      {places.length > 0 && (
        <PlaceList
          ref={listRef}
          places={places}
          chosen={chosen}
          lights={lights}
          word={words.light}
          onPress={(i) => choose(i === chosen ? null : places[i].id)}
        />
      )}
      <div ref={tagsRef} className="anwyn-globe-tags">
        {places.map((place, i) => (
          <div key={place.id} className="anwyn-globe-tag" data-anwyn-chosen={i === chosen || undefined}>
            <span aria-hidden="true">{place.label}</span>
            {i === chosen && place.content !== undefined && <div className="anwyn-globe-content">{place.content}</div>}
          </div>
        ))}
      </div>
      {lines.length > 0 && <Routes lines={lines.map(([a, b]) => words.route(places[a].label, places[b].label))} />}
    </div>
  );
}
