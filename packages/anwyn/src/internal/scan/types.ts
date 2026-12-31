/** The languages it can colour by itself. For any other, pass `tokens`. */
export type CodeLang =
  | "tsx"
  | "ts"
  | "jsx"
  | "js"
  | "css"
  | "html"
  | "json"
  | "bash"
  | "diff"
  | "python"
  | "sql"
  | "yaml"
  | "go"
  | "rust"
  | "java"
  | "c"
  | "text";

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
