import { useState, type ReactElement } from "react";
import { Menu } from "./menu";
import type { CommandMenuProps } from "./types";
import { useShortcut } from "./use-shortcut";

/** Everything your site can do, a few letters away. Opens with Ctrl K or ⌘ K. */
export function CommandMenu({ open, onOpenChange, shortcut = "k", ...rest }: CommandMenuProps): ReactElement | null {
  useShortcut(shortcut, () => onOpenChange(!open));
  // It stays until it has finished leaving.
  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);

  if (!here) return null;
  return <Menu {...rest} open={open} onClose={() => onOpenChange(false)} onGone={() => setHere(false)} />;
}
