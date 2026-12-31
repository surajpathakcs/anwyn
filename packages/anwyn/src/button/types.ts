import type { ComponentPropsWithRef, ElementType, MouseEvent, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

// Exception to CONVENTIONS §4.8 (no looks by prop): a tone says how important the action is, not how it's decorated.
/**
 * How much a button asks to be pressed. "solid": the one main action. "soft": a tint, for the others.
 * "plain": only its words until it's pointed at.
 */
export type ButtonVariant = "solid" | "soft" | "plain";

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
  variant?: ButtonVariant;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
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
  render?: undefined;
}

/** A link that looks like a button. */
export interface LinkButtonProps extends SharedProps, Omit<ComponentPropsWithRef<"a">, "children" | "href"> {
  /** Where it goes. Giving it makes the button a real link. */
  href: string;
  /** The component to render the link with, such as Next.js's `Link`. Default "a". */
  as?: ElementType;
  render?: undefined;
}

/** A button that looks like itself and is the link you give it. */
export interface RenderButtonProps extends SharedProps, Omit<ComponentPropsWithRef<"a">, "children" | "href"> {
  /**
   * The finished link, such as `<Link href="/pricing" />`. The address is its own. Unlike `as`, it can be given from a
   * server component.
   */
  render: ReactElement;
  href?: undefined;
  as?: undefined;
}

export type ButtonProps = PressButtonProps | LinkButtonProps | RenderButtonProps;

/** What an animated button does when it's pressed: something, or go somewhere. */
export type Action =
  | (Omit<ComponentPropsWithRef<"button">, "children"> & { href?: undefined; as?: undefined; render?: undefined })
  | (Omit<ComponentPropsWithRef<"a">, "children" | "href"> & {
      /** Where it goes. Giving it makes the button a real link. */
      href: string;
      /** The component to render the link with, such as Next.js's `Link`. Default "a". */
      as?: ElementType;
      render?: undefined;
    })
  | (Omit<ComponentPropsWithRef<"a">, "children" | "href"> & {
      /** The finished link, such as `<Link href="/pricing" />`. It can be given from a server component. */
      render: ReactElement;
      href?: undefined;
      as?: undefined;
    });

/** The same props when the link is a finished element. Said apart, so TypeScript knows what `onClick` is given. */
export type WithRender<Props> = Extract<Props, { render: ReactElement }>;

interface Themed {
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export type RollButtonProps = Action &
  Themed & {
    /** Its words, as plain text: each letter rolls on its own. */
    children: string;
    /** What sits in the disc. Default: an arrow. */
    icon?: ReactNode;
  };

export type LiquidButtonProps = Action &
  Themed & {
    children: ReactNode;
    /** What sits in the drop. Default: an arrow. */
    icon?: ReactNode;
  };

export type PourButtonProps = Action &
  Themed & {
    /** Its words. They're drawn twice, once in each colour, so leave out anything with an id. */
    children: ReactNode;
  };

export type MagneticButtonProps = Action &
  Themed & {
    children: ReactNode;
    /** How much it asks to be pressed. Default "solid". */
    variant?: ButtonVariant;
    /** How far it follows the mouse, as a share of the distance: 0 to 1. Default 0.25. */
    strength?: number;
    /** How near its edge the mouse has to come, in pixels. Default 48. */
    reach?: number;
  };

export type GlassButtonProps = Action & {
  children: ReactNode;
};

export type ExpandButtonProps = Action &
  Themed & {
    /** What shows while it's closed. */
    icon: ReactNode;
    /** The words it opens to show. Always its name for screen readers. */
    children: ReactNode;
    /** How much it asks to be pressed. Default "solid". */
    variant?: ButtonVariant;
  };

export interface MorphButtonProps extends Themed, Omit<ComponentPropsWithRef<"button">, "children"> {
  /** What it turns from and to: menu and close, play and pause, copy and tick, plus and minus. */
  icon: "menu" | "play" | "copy" | "plus";
  /** Whether it shows the second icon. */
  pressed: boolean;
  /** Its name for screen readers, such as "Menu". */
  label: string;
  /** How much it asks to be pressed. Default "soft". */
  variant?: ButtonVariant;
}

export interface LikeButtonProps extends Themed, Omit<ComponentPropsWithRef<"button">, "children"> {
  liked: boolean;
  /** Called when it's pressed, with what it should become. */
  onLikedChange: (liked: boolean) => void;
  /** How many people like it, shown beside the heart. Include this visitor's own when `liked` is true. */
  count?: number;
  /** Its name for screen readers. Default "Like". */
  label?: string;
  /** How much it asks to be pressed. Default "soft". */
  variant?: ButtonVariant;
}

interface Confirmed extends Themed {
  /** Called once it's confirmed. Return a promise and the button shows the work. */
  onConfirm: () => unknown;
  /** Words for screen readers. Each one you leave out keeps its default. */
  labels?: ButtonLabels;
}

export interface HoldButtonProps extends Confirmed, Omit<ComponentPropsWithRef<"button">, "children" | "onClick"> {
  /** What holding does, and that it has to be held: "Hold to delete". */
  children: ReactNode;
  /** How long to hold, in milliseconds. Default 1200. */
  hold?: number;
  /** Shown in place of its words for a moment, when it's let go too soon. Default "Keep holding". */
  nudge?: string;
  /** Told to screen readers after its name. Default "Press and hold to confirm". */
  hint?: string;
}

export interface SlideButtonProps extends Confirmed, Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What sliding does, such as "Slide to pay". Also the knob's name for screen readers. */
  children: string;
  /**
   * The status to show, if you track the work yourself, such as a form's. The knob waits at the end while it's
   * "busy" or "done", and goes home otherwise. Left out, it follows the promise from `onConfirm`.
   */
  status?: ButtonStatus;
}
