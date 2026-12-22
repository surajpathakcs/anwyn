import type { ComponentPropsWithRef, ElementType, MouseEvent, ReactNode } from "react";
import type { Theme } from "../internal/media";

// Exception to CONVENTIONS §4.8 (no looks by prop): a tone says how important the action is, not how it's decorated.
/**
 * How much a button asks to be pressed. "solid": the one main action. "soft": a tint, for the others.
 * "plain": only its words until it's pointed at.
 */
export type ButtonTone = "solid" | "soft" | "plain";

/** What the button's work is doing. */
export type ButtonStatus = "idle" | "busy" | "done" | "failed";

/** What screen readers hear when the status changes. */
export interface ButtonLabels {
  /** Default "Working". */
  busy?: string;
  /** Default "Done". */
  done?: string;
  /** Default "Failed". */
  failed?: string;
}

interface SharedProps {
  /** The button's words, with an icon before or after them if you like. An svg inside is sized to the text. */
  children: ReactNode;
  /** How much it asks to be pressed. Default "solid". */
  tone?: ButtonTone;
  /** Which palette it uses. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** A button that does something. */
export interface PressButtonProps extends SharedProps, Omit<ComponentPropsWithRef<"button">, "children" | "onClick"> {
  /**
   * Called when it's pressed. Return a promise and the button shows the work: a ring while it runs, then a tick, or
   * a mark if it was rejected. It can't be pressed again until the work is over.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
  /** The status to show, if you track the work yourself. Left out, the button follows the promise or the form. */
  status?: ButtonStatus;
  /** Words for screen readers. Each one you leave out keeps its default. */
  labels?: ButtonLabels;
  href?: undefined;
  as?: undefined;
}

/** A link that looks like a button. */
export interface LinkButtonProps extends SharedProps, Omit<ComponentPropsWithRef<"a">, "children" | "href"> {
  /** Where it goes. Giving it makes the button a real link. */
  href: string;
  /** The component to render the link with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
}

export type ButtonProps = PressButtonProps | LinkButtonProps;
