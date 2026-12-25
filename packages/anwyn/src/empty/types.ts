import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface EmptyProps extends Omit<ComponentPropsWithRef<"div">, "title" | "children"> {
  /** What isn't here. Change it, say for a search that found nothing, and it changes in place. */
  title: ReactNode;
  /** A line more: why, or what to do. */
  text?: ReactNode;
  /** The way out: usually one button or link. */
  action?: ReactNode;
  /** A drawing of what will be here, or one of your own. `null` for none. Default "list". */
  picture?: "list" | "photos" | "messages" | "search" | "chart" | ReactElement | null;
  /** It has just taken the place of results: screen readers are told. Default false. */
  live?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
