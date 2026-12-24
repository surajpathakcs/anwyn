import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { AvatarGroupLabels } from "./labels";

export type AvatarStatus = "online" | "away" | "busy" | "offline";

export interface AvatarProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** Whose it is. Gives the initials and their tint, and is what screen readers hear. "" hides it from them. */
  name: string;
  /** Their photo. It fades in when it's ready; until then, and if it fails, the initials are there. */
  src?: string;
  /** A small mark in the corner, a different shape for each. */
  status?: AvatarStatus;
  /** What screen readers hear for the status. Default: "online", "away", "busy" or "offline". */
  statusLabel?: string;
  /** Default "circle". */
  shape?: "circle" | "square";
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface AvatarGroupProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The Avatars, or links and buttons with an Avatar in them. */
  children: ReactNode;
  /** How many faces to show before "+5", where there's room. A single one left over is shown, as it takes the same room. Default 4. */
  max?: number;
  /** How many people there are, when you haven't loaded them all. Default: as many as the children. */
  total?: number;
  /** Who they are together, for screen readers: "Staff on duty". */
  label: string;
  /** Makes "+5" a button. */
  onMore?: () => void;
  /** The words it uses. */
  labels?: Partial<AvatarGroupLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
