import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type { Theme };

export type TerminalStep =
  /** A command, typed. */
  | { run: string }
  /** What it prints, `after` this many ms. Default 320. */
  | { out: ReactNode; after?: number }
  /** A question, and the answer that is typed after it. */
  | { ask: string; answer: string };

export interface TerminalLabels {
  /** Its name for screen readers, when it has no title. Default "Terminal". */
  terminal: string;
  /** Default "Copy". */
  copy: string;
  /** Default "Copied". */
  copied: string;
  /** Default "Couldn't copy: select it by hand". */
  refused: string;
  /** Shows the rest at once. Default "Skip". */
  skip: string;
  /** Default "Play again". */
  again: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<figure>`. */
export interface TerminalProps extends Omit<ComponentPropsWithRef<"figure">, "title" | "children"> {
  steps: readonly TerminalStep[];
  /** A few words above it, such as the folder it's in. */
  title?: string;
  /** Begins when it's seen, or at once. Default "view". */
  when?: "view" | "mount";
  /** What stands before a command. Default "$". Never copied or read out. */
  prompt?: string;
  /** Has a button that copies the commands, and only those. None without a `run`. Default true. */
  copy?: boolean;
  labels?: Partial<TerminalLabels>;
  /** Paper in the light, slate in the dark. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
