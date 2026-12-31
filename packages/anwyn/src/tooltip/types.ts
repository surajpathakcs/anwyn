import type { ComponentPropsWithRef, ElementType, HTMLAttributes, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Which side of its element a tooltip sits on. */
export type TooltipSide = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
  /** What it says. Words only: nothing in it can be reached by keyboard. */
  content: ReactNode;
  /** The one element it describes. It has to pass on props such as `onFocus` to a real element. */
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  /** The side it prefers. It takes the other when there's no room. Default "top". */
  side?: TooltipSide;
  /** How long the mouse rests before it shows, in milliseconds. Default 450. */
  delay?: number;
  /** Keys that do the same thing, with a space between each, such as "Ctrl B". */
  shortcut?: string;
  /** For the pill. */
  className?: string;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

interface PreviewShared extends Omit<ComponentPropsWithRef<"a">, "title" | "href"> {
  /** The card's first line. */
  title: ReactNode;
  /** A line under it. */
  description?: ReactNode;
  /** The card's photo. It's decoration, so it has no alt text. */
  image?: string;
  /** Where it leads, such as "skyemuseum.org". */
  site?: ReactNode;
  /** The words of the link. */
  children: ReactNode;
  /** Which palette the card uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export type PreviewProps = PreviewShared &
  (
    | {
        /** Where the link goes. */
        href: string;
        /** What to render the link with, such as your router's Link. Default "a". */
        as?: ElementType;
        render?: undefined;
      }
    | {
        /** The finished link, such as `<Link href="/skye" />`. It can be given from a server component. */
        render: ReactElement;
        href?: undefined;
        as?: undefined;
      }
  );
