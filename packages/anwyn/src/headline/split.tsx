// The children with their words wrapped while they arrive, and the same tree with plain strings otherwise.
import { Children, Fragment, cloneElement, isValidElement, type ReactNode } from "react";
import type { HeadlineBy } from "./types";
import { tokens, type Cursor } from "./words";

/** Every text in the tree, to tell when the words have changed. */
export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

/**
 * One node out for each node in, keyed the same whether split or not, so a link keeps its place in the page (and the
 * focus) when the words are put back.
 */
export function split(node: ReactNode, by: HeadlineBy | null, cursor: Cursor = { joined: false }): ReactNode {
  return Children.toArray(node).map((child, i) => {
    if (typeof child === "string" || typeof child === "number" || typeof child === "bigint") {
      return <Fragment key={`t${i}`}>{by ? words(String(child), by, cursor) : String(child)}</Fragment>;
    }
    if (!isValidElement<{ children?: ReactNode; dangerouslySetInnerHTML?: unknown }>(child)) return child;
    if (child.type === Fragment) {
      return <Fragment key={child.key}>{split(child.props.children, by, cursor)}</Fragment>;
    }
    if (child.type === "br" || child.type === "wbr") {
      cursor.joined = false;
      return child;
    }
    const whole =
      typeof child.type !== "string" ||
      child.props.dangerouslySetInnerHTML !== undefined ||
      child.props.children === undefined;
    if (!whole) return cloneElement(child, undefined, split(child.props.children, by, cursor));
    // A component, an <img>, an icon: it arrives as one word. The wrappers stay, so it's never mounted anew.
    const glued = by !== null && cursor.joined;
    if (by) cursor.joined = true;
    return (
      <Fragment key={child.key}>
        {glued ? "\u2060" : null}
        <span className={by ? "anwyn-headline-w" : "anwyn-headline-c"}>
          <span className={by ? "anwyn-headline-i" : "anwyn-headline-c"}>{child}</span>
        </span>
      </Fragment>
    );
  });
}

function words(text: string, by: HeadlineBy, cursor: Cursor): ReactNode {
  return tokens(text, by, cursor).map((token, i) =>
    "space" in token ? (
      token.space
    ) : (
      <Fragment key={i}>
        {/* A word joiner: without it a line may break between two boxes, even before a full stop. */}
        {token.glued ? "\u2060" : null}
        <span className="anwyn-headline-w">
          {token.parts.map((part, j) => (
            <span key={j} className="anwyn-headline-i">
              {part}
            </span>
          ))}
        </span>
      </Fragment>
    ),
  );
}
