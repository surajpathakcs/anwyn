import type { ComponentPropsWithRef, ReactNode } from "react";

export interface Panel {
  /** Names the panel in `value`. */
  id: string;
  /** Its title: upright along the panel while it's closed, large across it when it's open. */
  title: string;
  /** What else it says when it's open. Links are welcome. */
  detail?: ReactNode;
  /** The photo's address. */
  src: string;
  /** What the photo shows, for people who can't see it. "" if it only decorates. */
  alt: string;
  /** Which part of the photo stays in sight, as CSS `object-position`. Default "center". */
  position?: string;
}

export interface PanelsProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  /** The panels, in order. */
  items: readonly Panel[];
  /** The list's name for screen readers, such as "Rooms". */
  label: string;
  /** The open panel's id, if you keep track of it yourself. */
  value?: string;
  /** The panel to start with. Default: the first. */
  defaultValue?: string;
  /** Called with a panel's id when it opens. */
  onValueChange?: (id: string) => void;
  /** What opens a panel: a mouse resting on it for 80 milliseconds, or only a press. A press always does. Default "hover". */
  openOn?: "hover" | "press";
}
