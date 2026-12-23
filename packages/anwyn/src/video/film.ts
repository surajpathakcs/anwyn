// One film: what it's doing, and what can be asked of it. No React.
import { clamp } from "../internal/math";
import { recall, remember } from "./memory";
import { createSeeker, type Seeker } from "./seeker";

export interface FilmState {
  /** It has shown a frame of its own, so the still picture can go. */
  shown: boolean;
  playing: boolean;
  /** It should be playing, and has nothing to play. */
  waiting: boolean;
  ended: boolean;
  failed: boolean;
  /** In seconds. 0 until it's known. */
  length: number;
  /** The whole second it's at. */
  second: number;
  /** Its own shape, width by height. 0 until it's known. */
  ratio: number;
  volume: number;
  muted: boolean;
  /** The language of the captions that are on. */
  captions: string | null;
}

export interface Film {
  /** Give it its <video>. Returns what takes it away again. */
  attach: (video: HTMLVideoElement | null) => () => void;
  readonly video: HTMLVideoElement | null;
  get: () => FilmState;
  subscribe: (onChange: () => void) => () => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (at: number) => void;
  /** Where it is or is being taken, in seconds. */
  at: () => number;
  /** Holds it still while a hand is on the timeline. Returns what lets it go on. */
  grip: () => () => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  setCaptions: (lang: string | null) => void;
  retry: () => void;
}

const REST: FilmState = {
  shown: false,
  playing: false,
  waiting: false,
  ended: false,
  failed: false,
  length: 0,
  second: 0,
  ratio: 0,
  volume: 1,
  muted: false,
  captions: null,
};
const EVENTS = [
  "loadedmetadata",
  "loadeddata",
  "durationchange",
  "play",
  "playing",
  "pause",
  "waiting",
  "canplay",
  "seeking",
  "seeked",
  "timeupdate",
  "ended",
  "volumechange",
];

export function createFilm(): Film {
  let state = REST;
  let video: HTMLVideoElement | null = null;
  let seeker: Seeker | undefined;
  /** Whether it goes on once it's let go, while it's held. */
  let held: boolean | null = null;
  /** Asked to play, maybe before there was a <video>. */
  let wanted = false;
  const listeners = new Set<() => void>();

  const set = (next: Partial<FilmState>): void => {
    const keys = Object.keys(next) as (keyof FilmState)[];
    if (keys.every((key) => next[key] === state[key])) return;
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const at = (): number => seeker?.at() ?? 0;

  const read = (event?: Event): void => {
    if (!video) return;
    const { type } = event ?? {};
    if (type === "ended" || (type === "pause" && held === null)) wanted = false;
    const playing = held ?? (!video.paused && !video.ended);
    set({
      shown: state.shown || (type === "playing" && !video.seeking),
      playing,
      waiting: playing && (type === "waiting" || (state.waiting && type !== "playing" && type !== "canplay")),
      ended: video.ended,
      length: Number.isFinite(video.duration) ? video.duration : 0,
      second: Math.floor(at()),
      ratio: video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 0,
      volume: video.volume,
      muted: video.muted,
    });
  };
  const onError = ({ target }: Event): void => {
    // With several formats, only the last one's failure is the film's.
    const last = video?.querySelector("source:last-of-type");
    if (target === video || target === last) set({ failed: true, waiting: false, playing: false });
  };
  /** One at a time: another film of ours starting stops this one. */
  const onOther = ({ target }: Event): void => {
    if (target !== video && target instanceof HTMLVideoElement && target.matches(".anwyn-video-film")) video?.pause();
  };

  const play = (): void => {
    wanted = true;
    if (!video) return;
    set({ failed: false });
    // Refused, or stopped again before it began: it stays paused, with its button showing.
    // jsdom and old browsers return nothing.
    (video.play() as Promise<void> | undefined)?.catch(() => read());
  };
  const pause = (): void => {
    if (held === null) wanted = false;
    video?.pause();
  };

  return {
    attach(el) {
      if (!el) return () => undefined;
      video = el;
      seeker = createSeeker(el);
      const { volume = 1, muted = false, captions = null } = recall();
      el.volume = clamp(volume);
      el.muted = muted;
      state = { ...REST, captions };
      for (const type of EVENTS) el.addEventListener(type, read);
      el.addEventListener("error", onError, true);
      document.addEventListener("play", onOther, true);
      if (wanted) play();
      return () => {
        for (const type of EVENTS) el.removeEventListener(type, read);
        el.removeEventListener("error", onError, true);
        document.removeEventListener("play", onOther, true);
        el.pause();
        seeker?.dispose();
        seeker = undefined;
        video = null;
        held = null;
      };
    },
    get video() {
      return video;
    },
    get: () => state,
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    play,
    pause,
    toggle: () => (state.playing ? pause() : play()),
    seek(to) {
      seeker?.to(clamp(to, 0, state.length || Infinity));
      read();
    },
    at,
    grip() {
      if (held !== null) return () => undefined;
      held = state.playing;
      pause();
      return () => {
        const goes = held;
        held = null;
        if (goes) play();
        read();
      };
    },
    setVolume(volume) {
      if (!video) return;
      video.volume = Math.round(clamp(volume) * 100) / 100;
      video.muted = video.volume === 0;
      remember({ volume: video.volume, muted: video.muted });
    },
    setMuted(muted) {
      if (!video) return;
      video.muted = muted;
      if (!muted && video.volume === 0) video.volume = 0.5;
      remember({ volume: video.volume, muted });
    },
    setCaptions(captions) {
      set({ captions });
      remember({ captions });
    },
    retry() {
      video?.load();
      play();
    },
  };
}
