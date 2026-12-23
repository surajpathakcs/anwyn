import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** The languages it can colour by itself. For any other, pass `tokens`. */
export type CodeLang = "tsx" | "ts" | "jsx" | "js" | "css" | "html" | "json" | "bash" | "diff" | "text";

/** What a piece of code is, which decides its colour. */
export type CodeTokenKind =
  | "comment"
  | "keyword"
  | "string"
  | "number"
  /** The name of a function or component where it's called or made. */
  | "function"
  | "tag"
  /** An attribute, a CSS property or a JSON key. */
  | "property"
  | "punctuation";

/** A run of text on one line. Without a kind it's in the plain ink. */
export interface CodeToken {
  text: string;
  kind?: CodeTokenKind;
}

export interface CodeFile {
  /** The file's name. It is also what `file` and `onFileChange` go by. */
  name: string;
  code: string;
  /** Default: from the name's ending. */
  lang?: CodeLang;
  /** Your own highlighting: the file's lines, each as its tokens. */
  tokens?: readonly (readonly CodeToken[])[];
}

export interface CodeLabels {
  copy: string;
  copied: string;
  /** Said when the browser won't copy: the code is selected instead. */
  refused: string;
  /** The button that unfolds the rest. */
  more: (lines: number) => string;
  less: string;
  /** Names the block when it has no name of its own. */
  code: string;
}

export interface CodeProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** The text. Blank lines at its start and end are dropped. */
  code?: string;
  /** Its language. Default: from the ending of `name`, else plain text. */
  lang?: CodeLang;
  /** A file name above the code. */
  name?: string;
  /** Several files as tabs, instead of `code`, `lang`, `name` and `tokens`. */
  files?: readonly CodeFile[];
  /** The open file's name, if you keep track of it yourself. */
  file?: string;
  /** The file to start with. Default: the first. */
  defaultFile?: string;
  /** Called with a file's name when it's opened. */
  onFileChange?: (name: string) => void;
  /** The lines to look at, such as "2, 5-8". The others go quiet. */
  focus?: string;
  /** Shows line numbers. They're never copied or read out. Default false. */
  numbers?: boolean;
  /** Folds the code after this many lines, with a button for the rest. */
  lines?: number;
  /** Wraps long lines instead of scrolling sideways. Default false. */
  wrap?: boolean;
  /** Your own highlighting, from Shiki or a server: the lines, each as its tokens. */
  tokens?: readonly (readonly CodeToken[])[];
  /** What its buttons say. Default: English. */
  labels?: Partial<CodeLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
