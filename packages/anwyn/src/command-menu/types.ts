import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface Command {
  /** Unique among the commands. */
  id: string;
  /** What it does, and what's searched. */
  label: string;
  /** Called when it's chosen. The menu closes. */
  onSelect: () => void;
  /** The heading it's listed under. */
  group?: string;
  /** Other words to find it by, such as "colour theme night" for "Dark mode". */
  keywords?: string;
  /** Before the label: an svg or a small picture. */
  icon?: ReactNode;
  /** At the end of the row, such as where it goes or its own shortcut. */
  hint?: ReactNode;
}

export interface CommandMenuProps extends Omit<ComponentPropsWithRef<"dialog">, "open" | "children"> {
  commands: readonly Command[];
  open: boolean;
  /** Called when the menu asks to open (by its shortcut) or to close. */
  onOpenChange: (open: boolean) => void;
  /** The key that, with Ctrl or ⌘, opens and closes it. `null` for none. Default "k". */
  shortcut?: string | null;
  /** In the search field while it's empty. It names the menu for screen readers too. Default "What are you looking for?". */
  placeholder?: string;
  /** Shown when nothing matches. Default "Nothing like that here.". */
  empty?: ReactNode;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
