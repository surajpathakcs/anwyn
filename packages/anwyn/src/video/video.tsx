import { useEffect, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect } from "../internal/ref";
import { Cinema, type Phase } from "./cinema";
import { ratioOf, say } from "./clock";
import { Player } from "./player";
import { sourceOf, Sources } from "./sources";
import { keepFrame, Still } from "./still";
import type { VideoLabels, VideoProps } from "./types";
import { useFilm } from "./use-film";

const ENGLISH: VideoLabels = {
  open: (title, length) => `Play ${title}${length ? `, ${length}` : ""}`,
  again: (title) => `Play ${title} again`,
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  unmute: "Unmute",
  volume: "Volume",
  captions: (label) => `Captions: ${label ?? "off"}`,
  full: "Full screen",
  leaveFull: "Leave full screen",
  close: "Close",
  timeline: "Timeline",
  of: (at, length) => `${at} of ${length}`,
  spoken: say,
  failed: "The film didn't load.",
  retry: "Try again",
};

/** A still picture with a play button that opens into a player, and folds back when it's over. */
export function Video({
  src,
  title,
  poster,
  duration = 0,
  ratio = "16 / 9",
  opens = "grow",
  chapters,
  captions,
  previews = true,
  crossOrigin,
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: VideoProps): ReactElement {
  const says = { ...ENGLISH, ...labels };
  const [film, state] = useFilm();
  /** Nothing is fetched until someone points at it: until then it's "cold", and only a picture. */
  const [phase, setPhase] = useState<Phase | "cold">("cold");
  const still = useRef<HTMLButtonElement>(null);
  const kept = useRef<HTMLCanvasElement>(null);
  const inline = opens === "inline";

  const warm = (): void => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    setPhase((now) => (now === "cold" ? "ready" : now));
  };
  const start = (): void => {
    setPhase("open");
    // Not pointed at first, it plays as soon as there is a <video>.
    film.play();
  };
  const close = (): void => {
    keepFrame(state.ended ? null : film.video, kept.current);
    film.pause();
    setPhase("leaving");
  };

  // In place, the focus goes from the picture to the player and back, since each takes the other's place.
  const isOpen = phase === "open";
  const root = useRef<HTMLElement>(null);
  const returns = useRef(false);
  useIsoLayoutEffect(() => {
    if (!inline) return;
    if (isOpen) root.current?.querySelector<HTMLElement>(".anwyn-video-frame")?.focus({ preventScroll: true });
    else if (returns.current) focusBack(still.current, true);
    returns.current = false;
  }, [isOpen, inline]);

  // Over: back to its place by itself.
  useEffect(() => {
    const { video } = film;
    if (!isOpen || !video) return;
    const over = (): void => {
      keepFrame(null, kept.current);
      returns.current = !!root.current?.contains(document.activeElement);
      if (document.fullscreenElement) void document.exitFullscreen();
      setPhase(inline ? "ready" : "leaving");
    };
    video.addEventListener("ended", over);
    return () => video.removeEventListener("ended", over);
  }, [isOpen, inline, film]);

  const player = (
    <Player
      // Another film starts afresh.
      key={typeof src === "string" ? src : src.map((source) => source.src).join()}
      film={film}
      state={state}
      labels={says}
      videoRef={ref}
      src={src}
      crossOrigin={crossOrigin}
      poster={poster}
      title={title}
      chapters={chapters}
      captions={captions}
      previews={previews}
      onClose={inline ? undefined : close}
    />
  );
  return (
    <figure
      ref={root}
      {...rest}
      className={cx("anwyn-video", className)}
      style={{ aspectRatio: ratio, ...style }}
      data-anwyn-theme={theme}
      data-anwyn-state={phase}
    >
      {inline && phase !== "cold" ? player : null}
      {inline && isOpen ? null : (
        <Still
          ref={still}
          frame={kept}
          poster={poster}
          title={title}
          length={state.length || duration}
          ended={state.ended}
          labels={says}
          onWarm={warm}
          onOpen={start}
        />
      )}
      {!inline && phase !== "cold" ? (
        <Cinema
          phase={phase}
          title={title}
          theme={theme}
          ratio={state.ratio || ratioOf(ratio)}
          still={still}
          onClose={close}
          onGone={() => setPhase("ready")}
        >
          {player}
        </Cinema>
      ) : null}
      <noscript>
        <video src={sourceOf(src)} poster={poster} controls preload="none" aria-label={title}>
          <Sources src={src} />
        </video>
      </noscript>
    </figure>
  );
}
