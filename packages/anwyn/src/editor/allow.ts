// What may be in the text. Pure.
import type { Kind, Mark } from "./model";
import type { EditorMark } from "./types";

export interface Allowed {
  mark: (mark: Mark) => boolean;
  kind: (kind: Kind) => boolean;
  link: boolean;
}

export const EVERYTHING: readonly EditorMark[] = [
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "link",
  "heading",
  "bullets",
  "numbers",
  "quote",
  "codeblock",
];

const NAMES: Record<Kind, EditorMark | null> = {
  p: null,
  h2: "heading",
  h3: "heading",
  quote: "quote",
  code: "codeblock",
  ul: "bullets",
  ol: "numbers",
};

export function allowing(allow: readonly EditorMark[] = EVERYTHING): Allowed {
  return {
    mark: (mark) => allow.includes(mark),
    kind: (kind) => {
      const name = NAMES[kind];
      return name === null || allow.includes(name);
    },
    link: allow.includes("link"),
  };
}
