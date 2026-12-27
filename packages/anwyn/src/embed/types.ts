import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** What its buttons are called. */
export interface EmbedLabels {
  /** The still picture's button. `length` is spoken, and empty when it isn't known. */
  open: (title: string, length: string) => string;
  /** The same once it has played to its end. */
  again: (title: string) => string;
  close: string;
  /** A link to the film on its own site: for print, without scripts, and for an address it can't play. */
  watch: (title: string) => string;
  /** A length of time as people say it. */
  spoken: (seconds: number) => string;
}

export interface EmbedProps extends Omit<ComponentPropsWithRef<"figure">, "children" | "title"> {
  /** A YouTube or Vimeo address, or their address for embedding. A `t=` or `start=` in it is kept. */
  src: string;
  /** Its name: shown over the open film, and read out. */
  title: string;
  /** The still picture. Without one, a YouTube film's own is fetched from YouTube; Vimeo gets a plain ground. */
  poster?: string;
  /** Its length in seconds, shown on the picture. */
  duration?: number;
  /** The shape of its place on the page, as in CSS. Default "16 / 9", and "9 / 16" for a YouTube Short. */
  ratio?: string;
  /** "grow" opens it into the middle of the screen, "inline" plays it where it is. Default "grow". */
  opens?: "grow" | "inline";
  /** Where to start, in seconds. Wins over the address. */
  start?: number;
  /** Passed on to their player, such as `{ rel: "0" }`. */
  params?: Readonly<Record<string, string>>;
  labels?: Partial<EmbedLabels>;
  /** Which palette the still picture uses. Default "auto". */
  theme?: Theme;
}
