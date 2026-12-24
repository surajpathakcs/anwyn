import type { ComponentPropsWithRef, Ref } from "react";
import type { Theme } from "../internal/media";

/** Every word the piece shows or says. */
export interface SignatureLabels {
  /** Beneath the line on an empty pad. Default "Sign here". */
  hint: string;
  /** Names the button that takes back the last stroke. Default "Undo". */
  undo: string;
  /** Names the button that empties the pad. Default "Clear". */
  clear: string;
  /** The button that changes to typing. Default "Type it instead". */
  type: string;
  /** The button that changes back to the pad. Default "Draw it instead". */
  draw: string;
  /** Names the field for a typed signature. Default "Your name". */
  typed: string;
  /** What the pad says once it is signed. Default "Signed, 4 strokes". */
  signed: (strokes: number) => string;
  /** What the pad says while it is empty. Default "Not signed". */
  empty: string;
  /** The message when a required signature is missing. Default "Please sign here." */
  required: string;
}

/** A signature as it would be stored. */
export interface SignatureValue {
  /** The whole SVG as text, drawn in currentColor. */
  svg: string;
  /** How many strokes it has; 0 for a typed one. */
  strokes: number;
}

/** What a `handle` ref can ask of the pad. */
export interface SignatureHandle {
  /** Empties it. Undo brings it back. */
  clear: () => void;
  /** Takes back the last stroke, or brings back what was cleared. */
  undo: () => void;
  /** The SVG as text, or null when there is nothing. */
  toSVG: () => string | null;
  /**
   * A picture of it, or null when there is nothing or no canvas. `width` in pixels, 16 to 4096, default 1000.
   * `type` default "image/png". `colour` default the dark ink, whatever the theme.
   */
  toBlob: (options?: { width?: number; type?: "image/png" | "image/webp"; colour?: string }) => Promise<Blob | null>;
}

export interface SignatureProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** What is being signed, in words above the pad. */
  label: string;
  /** The name under which a form gets the SVG. */
  name?: string;
  /** Stops a form being sent until it is signed. Default false. */
  required?: boolean;
  /** Default false. */
  disabled?: boolean;
  /** Called after each stroke, undo, clear or typed letter. null when empty. */
  onChange?: (signature: SignatureValue | null) => void;
  /** Whether it may be typed instead, which is the way by keyboard. Default true. */
  typed?: boolean;
  /** How heavy the pen is, 0.5 to 3, for strokes drawn from now on. Default 1. */
  weight?: number;
  /** What is wrong, if anything. The pad gives a small nudge when this appears or changes. */
  error?: string | null;
  labels?: Partial<SignatureLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the system setting. Default "auto". */
  theme?: Theme;
  handle?: Ref<SignatureHandle>;
}
