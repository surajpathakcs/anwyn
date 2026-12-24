import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { AlertLabels } from "./labels";

export type AlertTone = "info" | "good" | "warn" | "bad";
export type AlertLive = "off" | "polite" | "assertive";

export interface AlertProps extends Omit<ComponentPropsWithRef<"div">, "title" | "children"> {
  /** What kind of message it is. Default "info". */
  tone?: AlertTone;
  /** The message in a few words. */
  title?: ReactNode;
  /** The rest of it. */
  children?: ReactNode;
  /** A button or a link: what to do about it. */
  action?: ReactNode;
  /** Instead of the tone's own drawing; null for none. */
  icon?: ReactNode;
  /** Whether it's open, if you keep track of it yourself. */
  open?: boolean;
  /** Whether it starts open. Default true. */
  defaultOpen?: boolean;
  /** Gives it a close button. Called once it has closed, so you may take it out of the page. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How screen readers are told. Default: "off" for one that's in the page from the start, and for one that appears
   * "assertive" if its tone is "bad", or else "polite".
   */
  live?: AlertLive;
  /** The words it uses. */
  labels?: Partial<AlertLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface BannerProps extends AlertProps {
  /** Keeps it at the top of the window while the page scrolls. Default false. */
  sticky?: boolean;
  /**
   * A name for this message in localStorage. Once closed it stays closed on this device, and isn't seen for a moment on
   * the next visit either. Gives it a close button. Use another name for the next message.
   */
  remember?: string;
}
