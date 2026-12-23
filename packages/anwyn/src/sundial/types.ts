import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { DialDay } from "./dial";

/** What the dial shows at one moment. */
export interface SundialMoment {
  /** The moment shown, in ms since 1970 (UTC). */
  time: number;
  /** True when it's the live time (or the `time` prop), false while scrubbing. */
  live: boolean;
  /** The sun's height above the horizon, in degrees (negative below). */
  altitude: number;
  /** The sun's compass direction, in degrees clockwise from north. */
  azimuth: number;
  /** Today's sunrise and sunset in the place, ms, or null when they don't happen today. */
  sunrise: number | null;
  sunset: number | null;
  /** "day" or "night" when the sun stays up or down all day (polar), otherwise null. */
  polar: "day" | "night" | null;
  /** The time as shown, formatted for `locale` in the place's time zone (for example "3:42 PM"). */
  formatted: string;
}

export interface SundialProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** Latitude of the place, in degrees, −90 (south) to 90 (north). */
  latitude: number;
  /** Longitude of the place, in degrees, −180 (west) to 180 (east). */
  longitude: number;
  /** The place's IANA time zone, such as "Asia/Kathmandu". Hours on the dial and the caption use it. */
  timeZone: string;
  /** The place's name, used in the caption and the accessible name. */
  place: string;
  /** Show this moment instead of the live time (ms since 1970, or a Date). Default: the live time. */
  time?: number | Date;
  /** Language and region for times, such as "en-GB". Default: the visitor's. */
  locale?: string;
  /** 12 or 24 hour times. Default: the locale's. */
  hourCycle?: "h12" | "h23";
  /** The line under the dial. true: the built-in one; false: none; or a function that gets the moment. Default true. */
  caption?: boolean | ((moment: SundialMoment) => ReactNode);
  /** Which palette the stone uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Accessible name of the dial. Default `Sundial for ${place}`. */
  label?: string;
}

export interface View {
  moment: SundialMoment;
  /** Minutes after local midnight of the shown time. */
  minutes: number;
}

export interface DayState {
  day: DialDay;
  /** The next local day's sunrise, for the night caption. */
  nextSunrise: number | null;
}
