import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { layOn } from "./corners";
import { createEngine, type Engine } from "./engine";
import type { SceneProps, SceneState } from "./types";

/** Your page on the screen of a device in a photograph. The screen wakes, and lights the room it stands in. */
export function Scene({
  room,
  shot,
  alt,
  children,
  label,
  width = 1120,
  scroll = "auto",
  stops,
  light,
  awake,
  defaultAwake,
  onAwakeChange,
  labels,
  loading = "lazy",
  crossOrigin,
  className,
  style,
  ref,
  ...rest
}: SceneProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const engine = useRef<Engine | null>(null);
  const still = useReducedMotion();
  const [state, setState] = useState<SceneState>("loading");
  const [tall, setTall] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [own, setOwn] = useState(defaultAwake);
  const on = awake ?? own;

  const across = width > 0 ? width : 1120;
  const height = Math.round(across / (room.ratio && room.ratio > 0 ? room.ratio : 1.6));
  const laid = layOn(room.screen, across, height);

  const wake = (): void => {
    setOwn(true);
    onAwakeChange?.(true);
  };
  const latest = useLatest({ room, stops, on, wake, playing });

  // What starts the engine over. Objects are compared by what they hold, so they can be written in place.
  const key = JSON.stringify([room, stops]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!laid) warnOnce("scene-corners", "Scene: `room.screen` needs four corners, clockwise from the top left.");
    const { room: now, stops: rests, on: first, playing: moving } = latest.current;
    const made = createEngine(el, {
      room: now,
      width: across,
      height,
      scroll: still ? "none" : scroll,
      stops: rests,
      lit: light !== undefined,
      still,
      awake: first,
      onState: setState,
      onReady: () => latest.current.wake(),
      onTall: setTall,
    });
    made.setPlaying(moving);
    engine.current = made;
    return () => {
      made.dispose();
      engine.current = null;
      setState("loading");
    };
  }, [key, laid, shot, crossOrigin, across, height, scroll, light, still, latest]);

  useEffect(() => {
    if (on !== undefined) engine.current?.setAwake(on);
  }, [on]);
  useEffect(() => engine.current?.setPlaying(playing), [playing]);

  const [asleep, bright] = room.brightness ?? [1, 1];
  const darkness = { "--anwyn-scene-dark": 1 - asleep, "--anwyn-scene-bright": 1 - bright } as CSSProperties;
  const layer = { alt: "", loading, draggable: false, "aria-hidden": true } as const;
  const screen = (
    <div
      className="anwyn-scene-screen"
      style={{ width: across, height, transform: laid ?? undefined, display: laid ? undefined : "none" }}
    >
      {shot === undefined ? (
        <div className="anwyn-scene-live" inert={!(on ?? still)}>
          {children}
        </div>
      ) : (
        <>
          <img className="anwyn-scene-shot" src={shot} alt={alt} crossOrigin={crossOrigin} loading={loading} />
          <div className="anwyn-scene-page" aria-hidden="true" />
        </>
      )}
      <div className="anwyn-scene-cover" />
      <div className="anwyn-scene-back" />
      {room.mirror ? <img {...layer} data-anwyn-layer="" className="anwyn-scene-mirror" src={room.mirror} /> : null}
      <div className="anwyn-scene-sheen" />
    </div>
  );

  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      {...rest}
      ref={merged}
      className={cx("anwyn-scene", className)}
      style={
        { aspectRatio: `${room.size[0]} / ${room.size[1]}`, "--anwyn-scene-light": light, ...style } as CSSProperties
      }
      data-anwyn-state={state}
      data-anwyn-cut={room.cut ? "" : undefined}
    >
      <div className="anwyn-scene-in">
        <div
          className="anwyn-scene-space"
          style={
            {
              width: room.size[0],
              height: room.size[1],
              "--anwyn-scene-across": `${room.size[0]}px`,
            } as CSSProperties
          }
        >
          {screen}
        </div>
        <img {...layer} className="anwyn-scene-photo" src={room.photo} />
        {room.dim ? (
          <img {...layer} data-anwyn-layer="" className="anwyn-scene-dim" src={room.dim} style={darkness} />
        ) : null}
        {room.glow?.map((src, i) => (
          <img {...layer} data-anwyn-layer="" key={i} className="anwyn-scene-glow" src={src} />
        ))}
        {shot !== undefined && scroll === "auto" && tall && !still ? (
          <button
            type="button"
            className="anwyn-scene-pause"
            aria-label={playing ? (labels?.pause ?? "Pause") : (labels?.play ?? "Play")}
            onClick={() => setPlaying(!playing)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d={playing ? "M9 7v10M15 7v10" : "M9 6.5v11l8.5-5.5z"} />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}
