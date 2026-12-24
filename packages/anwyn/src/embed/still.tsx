import type { ReactElement, Ref } from "react";
import { write } from "./labels";

interface StillProps {
  ref: Ref<HTMLButtonElement>;
  poster: string | undefined;
  name: string;
  /** In seconds, 0 if it isn't known. */
  length: number;
  ended: boolean;
  onWarm: () => void;
  onOpen: () => void;
}

/** The picture at rest, all of it one button. */
export function Still({ ref, poster, name, length, ended, onWarm, onOpen }: StillProps): ReactElement {
  return (
    <button
      ref={ref}
      type="button"
      className="anwyn-embed-still"
      aria-label={name}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      onClick={onOpen}
    >
      {poster ? <img src={poster} alt="" decoding="async" /> : null}
      <span className="anwyn-embed-invite">
        <span className="anwyn-embed-glass">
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
        {length > 0 ? <span className="anwyn-embed-length">{write(length)}</span> : null}
      </span>
    </button>
  );
}
