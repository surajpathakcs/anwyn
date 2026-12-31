import type { ComponentPropsWithRef, Ref } from "react";
import type { Theme } from "../internal/media";

export interface VideoSource {
  src: string;
  /** Its MIME type, such as "video/webm", so a browser can skip what it can't play. */
  type?: string;
}

export interface VideoChapter {
  /** When it starts, in seconds. */
  at: number;
  title: string;
}

export interface VideoCaptions {
  /** A WebVTT file. */
  src: string;
  /** Its language, such as "en". */
  lang: string;
  /** Its language as people say it, such as "English". */
  label: string;
}

/** What the player's buttons are called. */
export interface VideoLabels {
  /** The still picture's button. `length` is spoken, and empty when it isn't known. */
  open: (title: string, length: string) => string;
  /** The same once it has played to its end. */
  again: (title: string) => string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  volume: string;
  /** `label` is the language that is on, or null. */
  captions: (label: string | null) => string;
  full: string;
  leaveFull: string;
  close: string;
  timeline: string;
  /** Where it is, for the timeline. Both times are spoken. */
  of: (at: string, length: string) => string;
  /** A length of time as people say it. */
  spoken: (seconds: number) => string;
  failed: string;
  retry: string;
}

export interface VideoProps extends Omit<ComponentPropsWithRef<"figure">, "children" | "ref" | "title"> {
  /** A film's address, or the same film in several formats. */
  src: string | readonly VideoSource[];
  /** Its name: shown while it plays, and read out. */
  title: string;
  /** The still picture. */
  poster?: string;
  /** Its length in seconds, to show before anything is loaded. */
  duration?: number;
  /** The shape of its place on the page, as in CSS. Default "16 / 9". */
  ratio?: string;
  /** "grow" opens it into the middle of the screen, "inline" plays it where it is. Default "grow". */
  opens?: "grow" | "inline";
  /** Its parts, in order. */
  chapters?: readonly VideoChapter[];
  captions?: readonly VideoCaptions[];
  /** Shows the frame under the pointer on the timeline. Default true. */
  previews?: boolean;
  /** For films and captions from another site, as on the <video> element. */
  crossOrigin?: "anonymous" | "use-credentials";
  labels?: Partial<VideoLabels>;
  /** Which palette the still picture uses. Over a film the controls are always light. Default "auto". */
  theme?: Theme;
  /** The <video> element. It's there from the moment someone points at the picture. */
  ref?: Ref<HTMLVideoElement>;
}
