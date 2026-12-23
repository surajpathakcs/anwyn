import type { ReactElement, Ref, RefObject } from "react";
import { write } from "./clock";
import type { VideoLabels } from "./types";

interface StillProps {
  ref: Ref<HTMLButtonElement>;
  /** Shows the frame it was stopped at. */
  frame: RefObject<HTMLCanvasElement | null>;
  poster: string | undefined;
  title: string;
  /** In seconds, 0 if it isn't known. */
  length: number;
  ended: boolean;
  labels: VideoLabels;
  onWarm: () => void;
  onOpen: () => void;
}

/** The picture at rest, all of it one button. */
export function Still({ ref, frame, poster, title, length, ended, labels, onWarm, onOpen }: StillProps): ReactElement {
  return (
    <button
      ref={ref}
      type="button"
      className="anwyn-video-still"
      aria-label={ended ? labels.again(title) : labels.open(title, length > 0 ? labels.spoken(length) : "")}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      onClick={onOpen}
    >
      {poster ? <img src={poster} alt="" decoding="async" /> : null}
      <canvas ref={frame} aria-hidden="true" />
      <span className="anwyn-video-invite">
        <span className="anwyn-video-glass">
          {ended ? (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M18.5 12a6.5 6.5 0 1 1-2-4.7M17 3.5v4h-4" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M8.5 6v12l10-6z" fill="currentColor" />
            </svg>
          )}
        </span>
        {length > 0 ? <span className="anwyn-video-length">{write(length)}</span> : null}
      </span>
    </button>
  );
}

/** Keeps the frame a film is at on a canvas. A film from another site may be drawn, only not read. */
export function keepFrame(video: HTMLVideoElement | null, canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const { videoWidth = 0, videoHeight = 0 } = video ?? {};
  // At its own size up to 1280: a still doesn't need more.
  const scale = Math.min(1, 1280 / (videoWidth || 1));
  canvas.width = Math.round(videoWidth * scale);
  canvas.height = Math.round(videoHeight * scale);
  if (video && videoWidth > 0) canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
}
