import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { Theme } from "../internal/media";

/** Elements LitText can render as. */
export type LitTextTag = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "blockquote";

export interface LitTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The text. Strings, numbers and ordinary elements (links, <em>, <strong>, <br>...) inside it keep working; each word lights on its own. */
  children: ReactNode;
  /** Which element to render. Default "p". */
  as?: LitTextTag;
  /** Ref to the rendered element. */
  ref?: Ref<HTMLElement>;
  /** Where on the screen the first word starts to light, as a fraction of the viewport height from the top. Default 0.85. */
  start?: number;
  /** Where on the screen the text's last line finishes lighting, as a fraction of the viewport height from the top. Default 0.45. */
  end?: number;
  /** How many words are part-lit at once (the softness of the edge), 1 to 12. Default 3. */
  spread?: number;
  /** Once fully lit, stay lit (don't dim again on the way back). Default false. */
  once?: boolean;
  /** Which palette the dimmed words use. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
