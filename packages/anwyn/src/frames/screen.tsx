import { useRef, useState, type ReactElement, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "../internal/media";
import { sourceOf } from "./source";
import type { FrameLabels, FrameProps } from "./types";
import { useFollow, usePlay, useScrolls } from "./use-inside";

type Inside = Pick<FrameProps, "children" | "src" | "as" | "label" | "scroll" | "labels">;

function Film({ src, label, labels }: { src: string; label: string; labels?: Partial<FrameLabels> }): ReactElement {
  const video = useRef<HTMLVideoElement>(null);
  const calm = useReducedMotion();
  const [asked, setAsked] = useState<boolean | null>(null);
  const plays = asked ?? !calm;
  usePlay(video, plays);
  return (
    <>
      <video ref={video} src={src} aria-label={label} muted loop playsInline preload="metadata" />
      <button
        type="button"
        className="anwyn-frames-play"
        aria-label={plays ? (labels?.pause ?? "Pause") : (labels?.play ?? "Play")}
        onClick={() => setAsked(!plays)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={plays ? "M9 7v10M15 7v10" : "M9 6.5v11l8.5-5.5z"} />
        </svg>
      </button>
    </>
  );
}

/** What is on the glass: laid out at the device's own width, and scaled to the frame. */
export function Screen({
  frame,
  status,
  children,
  src,
  as,
  label,
  scroll = false,
  labels,
}: Inside & { frame: RefObject<HTMLElement | null>; status?: ReactNode }): ReactElement {
  const inside = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const kind = src === undefined ? "live" : (as ?? sourceOf(src));
  const canScroll = kind === "live" || kind === "picture";
  const follows = scroll && canScroll && !calm;
  useFollow(frame, inside, follows);
  const scrolls = useScrolls(inside, canScroll && !follows);
  const name = scrolls ? (label ?? labels?.screen ?? "Screen") : kind === "live" ? label : undefined;

  return (
    <div className="anwyn-frames-screen">
      <div className="anwyn-frames-page" data-anwyn-kind={kind}>
        {status}
        <div
          ref={inside}
          className="anwyn-frames-inside"
          data-anwyn-follows={follows || undefined}
          // What scrolls has to be reachable by keyboard.
          tabIndex={scrolls ? 0 : undefined}
          role={name ? "region" : undefined}
          aria-label={name}
        >
          {src === undefined ? (
            children
          ) : kind === "picture" ? (
            <img src={src} alt={label} loading="lazy" decoding="async" draggable={false} />
          ) : kind === "video" ? (
            <Film src={src} label={label ?? ""} labels={labels} />
          ) : (
            <iframe src={src} title={label} loading="lazy" />
          )}
        </div>
      </div>
    </div>
  );
}
