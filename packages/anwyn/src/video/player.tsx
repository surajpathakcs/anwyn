import { useEffect, useRef, type KeyboardEvent, type ReactElement, type Ref } from "react";
import { useMergedRefs } from "../internal/ref";
import { Captions } from "./captions";
import { Controls } from "./controls";
import type { Film, FilmState } from "./film";
import { actFor } from "./keys";
import { sourceOf, Sources } from "./sources";
import type { VideoLabels, VideoProps } from "./types";
import { useFull } from "./use-full";
import { useQuiet } from "./use-quiet";

export interface PlayerProps extends Pick<
  VideoProps,
  "src" | "crossOrigin" | "poster" | "title" | "chapters" | "captions" | "previews"
> {
  film: Film;
  state: FilmState;
  labels: VideoLabels;
  /** The film's own <video>. */
  videoRef: Ref<HTMLVideoElement> | undefined;
  /** Puts a button to close it in the corner. */
  onClose?: () => void;
}

/** The film with everything on top of it. */
export function Player({ film, state, labels, videoRef, onClose, ...props }: PlayerProps): ReactElement {
  const { src, crossOrigin, poster, title, captions = [] } = props;
  const frame = useRef<HTMLDivElement>(null);
  /** A finger that finds the controls gone only brings them back. */
  const reveals = useRef(false);
  const video = useMergedRefs(film.attach, videoRef);
  const [quiet, wake] = useQuiet(frame, state.playing);
  const [full, toggleFull] = useFull(frame);

  // Off, then each language in turn.
  const nextCaptions = (): void => {
    const at = captions.findIndex(({ lang }) => lang === state.captions);
    film.setCaptions(captions[at + 1]?.lang ?? null);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    wake();
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    const act = actFor(event.key);
    // Space presses the button it's on.
    if (!act || (event.key === " " && (event.target as Element).matches("button"))) return;
    event.preventDefault();
    if (act.do === "toggle") film.toggle();
    else if (act.do === "skip") film.seek(film.at() + act.by);
    else if (act.do === "go") film.seek(act.to * state.length);
    else if (act.do === "volume") film.setVolume((state.muted ? 0 : state.volume) + act.by);
    else if (act.do === "mute") film.setMuted(!state.muted);
    else if (act.do === "full") toggleFull();
    else nextCaptions();
  };

  useEffect(() => {
    const el = frame.current;
    // Gone while it fills the screen, it gives the screen back.
    return () => {
      if (el && document.fullscreenElement === el) void document.exitFullscreen();
    };
  }, []);

  return (
    <div
      ref={frame}
      role="group"
      aria-label={title}
      // It has the focus when it opens, so the keys work at once and no button wears a ring.
      tabIndex={-1}
      className="anwyn-video-frame"
      data-anwyn-quiet={quiet || undefined}
      data-anwyn-shown={state.shown || undefined}
      onPointerDownCapture={(event) => {
        reveals.current = quiet && event.pointerType !== "mouse";
        wake();
      }}
      onPointerMove={wake}
      onKeyDown={onKeyDown}
    >
      <video
        ref={video}
        src={sourceOf(src)}
        crossOrigin={crossOrigin}
        className="anwyn-video-film"
        preload="metadata"
        playsInline
        aria-label={title}
      >
        <Sources src={src} />
        {captions.map((track) => (
          <track key={track.lang} kind="subtitles" src={track.src} srcLang={track.lang} label={track.label} />
        ))}
      </video>
      {poster ? <img src={poster} alt="" className="anwyn-video-poster" /> : null}
      {/* For the hand only: the keyboard has the button, and space. */}
      <div
        className="anwyn-video-surface"
        onClick={() => {
          if (!reveals.current && !state.failed) film.toggle();
        }}
      />
      <Captions film={film} lang={state.captions} />
      {state.failed ? (
        <div className="anwyn-video-failed" role="alert">
          <p>{labels.failed}</p>
          <button
            type="button"
            onClick={(event) => {
              // The button is about to go; the player around it has the same keys.
              event.currentTarget.closest<HTMLElement>(".anwyn-video-frame")?.focus({ preventScroll: true });
              film.retry();
            }}
          >
            {labels.retry}
          </button>
        </div>
      ) : null}
      <div className="anwyn-video-head">
        <p>{title}</p>
        {onClose ? (
          <button type="button" aria-label={labels.close} onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6.5 6.5l11 11m0-11-11 11" />
            </svg>
          </button>
        ) : null}
      </div>
      <Controls
        film={film}
        state={state}
        labels={labels}
        quiet={quiet}
        full={full}
        src={src}
        crossOrigin={crossOrigin}
        chapters={props.chapters}
        captions={captions}
        previews={props.previews}
        onCaptions={nextCaptions}
        onFull={toggleFull}
      />
    </div>
  );
}
