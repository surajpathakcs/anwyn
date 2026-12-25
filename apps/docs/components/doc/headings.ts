import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import type { Heading } from "@/components/shell/outline";

/** The words in some markup. */
function wordsOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? wordsOf(node.props.children) : "";
}

/** Gives each h2 directly in a page an id made from its words, so it can be linked to, and lists them. */
export function withHeadings(children: ReactNode): { content: ReactNode[]; headings: Heading[] } {
  const headings: Heading[] = [];
  const content = Children.toArray(children).map((child) => {
    if (!isValidElement(child) || child.type !== "h2") return child;
    const heading = child as ReactElement<{ id?: string; children?: ReactNode }>;
    const text = wordsOf(heading.props.children);
    const id =
      heading.props.id ??
      text
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    headings.push({ id, text });
    return cloneElement(heading, { id });
  });
  return { content, headings };
}
