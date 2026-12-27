import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface BadgeProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** What it says. Change it and the old words roll out as the new ones roll in. */
  children?: ReactNode;
  /** What kind of news it is. Default "neutral". */
  tone?: "neutral" | "good" | "warn" | "bad" | "info";
  /**
   * How loud it is. Default "soft".
   * Exception to CONVENTIONS §4.8: the three are for a list, for the one that matters, and for a busy ground.
   */
  variant?: "soft" | "solid" | "outline";
  /** A dot before the words. Default false. */
  dot?: boolean;
  /** The dot breathes: something is happening now. Default false. */
  pulse?: boolean;
  /** A number after the words, or alone. It rolls up as it grows and down as it shrinks. */
  count?: number;
  /** The most `count` shows: past it, "99+". Default 99. */
  max?: number;
  /** Gives it a button that takes it away. Called once it has folded up; if it's still here soon after, it unfolds. */
  onRemove?: () => void;
  /** The button's name for screen readers. Default: "Remove" and the words. */
  removeLabel?: string;
  /** Tells screen readers when it changes, when they next pause. Default false. */
  announce?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
