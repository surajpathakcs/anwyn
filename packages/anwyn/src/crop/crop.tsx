import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { PhotoIcon, TurnIcon } from "./icons";
import { LABELS } from "./labels";
import type { CropProps } from "./types";
import { useCrop } from "./use-crop";

/**
 * Fits a photograph into a frame. The photo has weight: it glides on when let go, springs back from past its edge, and
 * when you're done it flies into the place it was for.
 */
export function Crop({
  src,
  alt,
  ratio = 1,
  shape = ratio === 1 ? "round" : "rect",
  size = 512,
  type = "image/jpeg",
  quality = 0.9,
  maxZoom = 4,
  crossOrigin,
  onDone,
  onCancel,
  into,
  labels,
  theme = "auto",
  className,
  ...rest
}: CropProps): ReactElement {
  const id = useDomId("anwyn-crop");
  const words = { ...LABELS, ...labels };
  const most = Math.max(1, maxZoom);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const { count, state, busy, zoomTo, turn, done } = useCrop({
    src,
    ratio,
    size,
    type,
    quality,
    onDone,
    into,
    most,
    times: words.times,
    stage,
    frame,
    photo,
    slider,
  });

  return (
    <div
      {...rest}
      className={cx("anwyn-crop", className)}
      data-anwyn-theme={theme}
      data-anwyn-shape={shape}
      data-anwyn-state={state}
    >
      <div
        ref={stage}
        className="anwyn-crop-stage"
        role="group"
        data-anwyn-tall={ratio < 1 || undefined}
        tabIndex={0}
        aria-label={words.photo}
        aria-describedby={`${id}-help`}
        style={{ "--anwyn-crop-ratio": ratio } as CSSProperties}
      >
        <img
          key={count}
          ref={photo}
          className="anwyn-crop-photo"
          crossOrigin={crossOrigin}
          src={typeof src === "string" ? src : undefined}
          alt={alt}
          draggable={false}
        />
        <div ref={frame} className="anwyn-crop-frame" aria-hidden="true" />
        <p className="anwyn-crop-failed" role="alert">
          {state === "error" ? words.failed : null}
        </p>
      </div>
      <span id={`${id}-help`} style={srOnly}>
        {words.help}
      </span>
      <div className="anwyn-crop-tools">
        <PhotoIcon size="small" />
        <input
          ref={slider}
          type="range"
          className="anwyn-crop-zoom"
          min={1}
          max={most}
          step={0.01}
          defaultValue={1}
          disabled={state !== "ready"}
          aria-label={words.zoom}
          aria-valuetext={`1 ${words.times}`}
          onChange={(event) => zoomTo(Number(event.currentTarget.value))}
        />
        <PhotoIcon size="large" />
        <button
          type="button"
          className="anwyn-crop-turn"
          aria-label={words.turn}
          disabled={state !== "ready"}
          onClick={turn}
        >
          <TurnIcon />
        </button>
      </div>
      <div className="anwyn-crop-actions">
        {onCancel ? (
          <button type="button" className="anwyn-crop-cancel" onClick={onCancel}>
            {words.cancel}
          </button>
        ) : null}
        <button
          type="button"
          className="anwyn-crop-done"
          disabled={state !== "ready"}
          aria-busy={busy || undefined}
          aria-disabled={busy || undefined}
          onClick={() => void done()}
        >
          {words.done}
        </button>
      </div>
    </div>
  );
}
