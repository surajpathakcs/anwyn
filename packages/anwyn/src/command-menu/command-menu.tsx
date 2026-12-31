import { useState, type ReactElement } from "react";
import { useLastPress } from "../internal/use-last-press";
import { Menu } from "./menu";
import type { CommandMenuProps } from "./types";
import { useShortcut } from "./use-shortcut";

/** Everything your site can do, a few letters away. Opens with Ctrl K or ⌘ K. */
export function CommandMenu({ open, onOpenChange, shortcut = "k", ...rest }: CommandMenuProps): ReactElement | null {
  const lastPress = useLastPress();
  useShortcut(shortcut, () => onOpenChange(!open));
  // It stays until it has finished leaving.
  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);

  if (!here) return null;
  return (
    <Menu
      {...rest}
      open={open}
      lastPress={lastPress}
      onClose={() => onOpenChange(false)}
      onGone={() => setHere(false)}
    />
  );
}
