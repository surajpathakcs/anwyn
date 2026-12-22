import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { isSpace, tokens } from "./words";

interface Counter {
  n: number;
}

const word = (content: ReactNode, counter: Counter, key: string): ReactElement => (
  <span key={key} className="anwyn-lit-w" style={{ "--anwyn-lit-i": counter.n++ } as CSSProperties}>
    {content}
  </span>
);

/** Wraps every word of `node` in a span with its index, keeping elements and whitespace. */
export function split(node: ReactNode, counter: Counter): ReactNode {
  return Children.map(node, (child, index) => splitOne(child, counter, String(index)));
}

function splitOne(child: ReactNode, counter: Counter, key: string): ReactNode {
  if (typeof child === "string" || typeof child === "number") {
    const parts = tokens(String(child));
    return parts.map((t, j) => (isSpace(t) ? t : word(t, counter, `${key}.${j}`)));
  }
  if (!isValidElement<{ children?: ReactNode; dangerouslySetInnerHTML?: unknown }>(child)) return child; // null, boolean
  if (child.type === Fragment)
    return <Fragment key={child.key ?? key}>{split(child.props.children, counter)}</Fragment>;
  if (typeof child.type === "string") {
    if (child.type === "br" || child.type === "wbr") return child; // line breaks: no word
    if (child.props.dangerouslySetInnerHTML !== undefined || child.props.children === undefined) {
      return word(child, counter, key); // an <img>, an <svg> icon, raw HTML: lights as one word
    }
    return cloneElement(child, undefined, split(child.props.children, counter));
  }
  // A component: we can't see inside what it renders, so it lights as one word.
  return word(child, counter, key);
}
