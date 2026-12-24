import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { halve } from "./split";

/** The title in two halves. There are two of these: ink on the page, and light clipped with the picture. */
export function Title({ children, over = false }: { children: ReactNode; over?: boolean }): ReactElement {
  const inside =
    isValidElement<{ children?: ReactNode }>(children) && children.type === Fragment
      ? children.props.children
      : children;
  const [first, second] = halve<ReactNode>(
    Children.toArray(inside),
    (node) => isValidElement(node) && node.type === "br",
  );
  const Tag = over ? "div" : "h2";
  return (
    <Tag className="anwyn-approach-title" data-anwyn-over={over ? "" : undefined} aria-hidden={over || undefined}>
      <span>{first}</span> <span>{second}</span>
    </Tag>
  );
}
