import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from "react";
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { partAt, partsOf, snap, write } from "./clock";
import type { Film, FilmState } from "./film";
import { Preview } from "./preview";
import type { VideoLabels, VideoProps } from "./types";

/** How near the start of a chapter, in px, a dragged film is drawn to it. */
const REACH = 6;
const STEPS: Record<string, number> = { ArrowDown: -5, ArrowUp: 5, PageDown: -30, PageUp: 30 };

interface TimelineProps extends Pick<VideoProps, "src" | "crossOrigin" | "chapters" | "previews"> {
  film: Film;
  state: FilmState;
  labels: VideoLabels;
  /** Nobody is looking at it. */
  quiet: boolean;
}

/** Whether to fetch frames to show: only for a mouse, and not for someone saving data. */
const canPreview = (event: ReactPointerEvent): boolean =>
  event.pointerType === "mouse" && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Keeps the line at the film's moment, frame by frame while it plays and is looked at. */
function useProgress(film: Film, quiet: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const { video } = film;
    if (!el || !video) return;
    const draw = (): void => {
      const { length } = film.get();
      const { buffered } = video;
      const share = (at: number): string => String(length > 0 ? clamp(at / length) : 0);
      el.style.setProperty("--at", share(film.at()));
      el.style.setProperty("--loaded", share(buffered.length > 0 ? buffered.end(buffered.length - 1) : 0));
    };
    draw();
    if (quiet) return;
    const loop = createLoop({
      step: () => {
        draw();
        return !video.paused;
      },
    });
    const wake = (): void => loop.wake();
    const events = ["play", "seeking", "seeked", "progress", "durationchange"];
    for (const type of events) video.addEventListener(type, wake);
    wake();
    return () => {
      for (const type of events) video.removeEventListener(type, wake);
      loop.dispose();
    };
  }, [film, quiet]);
  return ref;
}

export function Timeline(props: TimelineProps): ReactElement {
  const { film, state, chapters = [], labels, previews, quiet, src, crossOrigin } = props;
  const { length, second } = state;
  const line = useProgress(film, quiet);
  const letGo = useRef<(() => void) | null>(null);
  /** The moment under the pointer, in seconds. */
  const [over, setOver] = useState<number | null>(null);
  const [frames, setFrames] = useState(false);
  useEffect(() => () => letGo.current?.(), []);

  const parts = partsOf(chapters, length);
  const share = (at: number): number => (length > 0 ? at / length : 0);
  const under = (event: ReactPointerEvent): number => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = clamp((event.clientX - box.left) / (box.width || 1)) * length;
    return snap(at, parts, (REACH / (box.width || 1)) * length);
  };

  const onMove = (event: ReactPointerEvent): void => {
    const at = under(event);
    setOver(at);
    if (previews && !frames && canPreview(event)) setFrames(true);
    if (letGo.current) film.seek(at);
  };
  const onDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || length === 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.setAttribute("data-anwyn-held", "");
    letGo.current = film.grip();
    onMove(event);
  };
  const onUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    event.currentTarget.removeAttribute("data-anwyn-held");
    letGo.current?.();
    letGo.current = null;
    if (event.pointerType !== "mouse") setOver(null);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const by = STEPS[event.key];
    if (!by) return;
    // Up and down belong to the slider here, not to the volume.
    event.preventDefault();
    event.stopPropagation();
    film.seek(film.at() + by);
  };

  const now = partAt(parts, second)?.title;
  const pointed = over === null ? undefined : partAt(parts, over)?.title;
  const spoken = labels.of(labels.spoken(second), labels.spoken(length));
  return (
    <div
      ref={line}
      role="slider"
      tabIndex={0}
      className="anwyn-video-timeline"
      aria-label={labels.timeline}
      aria-valuemin={0}
      aria-valuemax={Math.floor(length)}
      aria-valuenow={second}
      aria-valuetext={now ? `${spoken}, ${now}` : spoken}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => {
        if (!letGo.current) setOver(null);
      }}
      onKeyDown={onKeyDown}
    >
      {parts.map(({ from, to }) => (
        <span
          key={from}
          className="anwyn-video-part"
          style={{ "--from": share(from), "--to": length > 0 ? share(to) : 1 } as CSSProperties}
        />
      ))}
      {length > 0 ? (
        <span
          className="anwyn-video-peek"
          data-anwyn-shown={over !== null || undefined}
          style={{ "--over": share(over ?? 0) } as CSSProperties}
          aria-hidden="true"
        >
          {frames ? <Preview src={src} crossOrigin={crossOrigin} at={over ?? 0} /> : null}
          <span>
            {write(over ?? 0, length)}
            {pointed ? <b>{pointed}</b> : null}
          </span>
        </span>
      ) : null}
    </div>
  );
}
