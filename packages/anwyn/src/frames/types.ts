import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type { Theme };

/** What it's made of. */
export type FrameColour = "graphite" | "silver" | "sand";
export type FrameSource = "picture" | "video" | "page";

/** The words it says by itself. */
export interface FrameLabels {
  /** What scrolls inside, when it has no `label`. Default "Screen". */
  screen: string;
  /** The button over a video. Default "Pause". */
  pause: string;
  /** Default "Play". */
  play: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
interface SharedProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Default "graphite". The browser's is "silver". */
  colour?: FrameColour;
  /** Stands at an angle, and turns a little towards the mouse. "left" and "right" say which way it looks. Default false. */
  tilt?: boolean | "left" | "right";
  /** What's inside moves on as the page, or what the frame scrolls in, is scrolled. Not a page from another site. Default false. */
  scroll?: boolean;
  labels?: Partial<FrameLabels>;
  /** Follows your site's own switch with "auto". It changes the ground the frame throws its shadow on. Default "auto". */
  theme?: Theme;
}

interface LiveProps {
  /** Your own page, laid out at the device's own width. */
  children: ReactNode;
  src?: undefined;
  as?: undefined;
  /** What the page is called for screen readers. Default "Screen" when it scrolls, or else none. */
  label?: string;
}

interface SourceProps {
  /** The address of a picture, a video, or a page. */
  src: string;
  /** What it shows, for those who can't see it. */
  label: string;
  /** Which of the three it is, when the address doesn't say. Default: by its ending. */
  as?: FrameSource;
  children?: undefined;
}

export type FrameProps = SharedProps & (LiveProps | SourceProps);

export type PhoneProps = FrameProps & {
  /** The row with the time: over your page, above it, or none. Default "above", and none for a `src`. */
  status?: "over" | "above" | false;
};
export type TabletProps = FrameProps;
export type BrowserProps = FrameProps & {
  /** What stands in the address bar. */
  address?: string;
  /** How wide the page in it is laid out (px). Default 1280. */
  width?: number;
  /** How much of its height shows (px). Default 780. */
  height?: number;
};
