import type { ComponentPropsWithRef, ReactNode } from "react";

export interface HoloCardProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The card's face: anything. It's laid out as a column, so one part can take the space left over with `flex: 1`. */
  children?: ReactNode;
  /** An image or video that fills the card. What's on the face then sits at its foot. */
  picture?: ReactNode;
  /** The card's name. In a HoloHand, screen readers announce it when the card is held up. */
  label?: string;
  /** The foil's colours, as any CSS colours, at least two. Default: a soft pearl. */
  palette?: readonly string[];
  /** How far it tilts toward the pointer, in degrees, or false to keep it flat (the foil still follows the pointer). Default 11. */
  tilt?: number | false;
}

export interface HoloScreenProps extends ComponentPropsWithRef<"div"> {
  /** What shows through the squares: any CSS background. Default: a drift of moss greens. */
  background?: string;
}

export interface HoloHandProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The cards, usually HoloCards. Give each a `key`, and a `label` for screen readers. */
  children: ReactNode;
  /** Shown under a card while it's held up, or false for nothing. Default "Click anywhere or press Esc to put it back". */
  hint?: ReactNode | false;
  /** The accessible name of the hand. Default "Cards". */
  label?: string;
}
