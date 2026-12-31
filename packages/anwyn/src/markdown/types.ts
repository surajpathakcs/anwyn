import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface MarkdownLabels {
  /** On the button of a block of code. */
  copy: string;
  /** Said once it's copied. */
  copied: string;
  /** Said when the browser won't copy: the code is selected instead. */
  refused: string;
  /** Names a block of code, and a table, that scroll. */
  code: string;
  table: string;
  /** Names a box in a list of things to do. */
  done: string;
  todo: string;
}

/** What `renderCode` is given. */
export interface MarkdownCode {
  code: string;
  /** What was written after the fence, such as "tsx" or "mermaid". Empty if nothing was. */
  lang: string;
  /** False while more of it is on its way. */
  done: boolean;
}

/** What `renderLink` is given. */
export interface MarkdownLink {
  /** Already checked: http, https, mailto, tel, or a place on your own site. */
  href: string;
  title?: string;
  children: ReactNode;
}

export interface MarkdownProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The Markdown, as much of it as there is so far. */
  text: string;
  /** While true, more is coming: words are let out at a steady pace, and what's half written is shown as if it were whole. Default false. */
  streaming?: boolean;
  /** The level a "#" gets on your page, from 1 to 6. Those under it follow. Default 3. */
  topHeading?: number;
  /**
   * Which pictures may load: all, none, or those you say yes to. Default false, which shows a link instead: a picture's
   * address can carry what was said in a conversation to whoever owns it.
   */
  images?: boolean | ((src: string) => boolean);
  /** Draws a block of code yourself, such as a diagram. Return undefined to leave it to us. */
  renderCode?: (block: MarkdownCode) => ReactNode;
  /** Draws a link yourself, with your router's Link or as a citation. Return undefined to leave it to us. */
  renderLink?: (link: MarkdownLink) => ReactNode;
  /** The words it says itself. Default: English. */
  labels?: Partial<MarkdownLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
