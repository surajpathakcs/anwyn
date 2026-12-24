import { useState, type ReactElement } from "react";
import { useMediaQuery } from "../internal/media";
import { Panel } from "./panel";
import type { DialogProps } from "./types";
import { useLastPress } from "../internal/use-last-press";

/** A modal dialog or drawer. It grows out of the button that opened it, and goes back into it. */
export function Dialog({ open, side = "center", ...rest }: DialogProps): ReactElement | null {
  const lastPress = useLastPress();
  const narrow = useMediaQuery("(max-width: 40rem)");
  // It stays until it has finished leaving.
  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);

  if (!here) return null;
  return (
    <Panel
      {...rest}
      open={open}
      side={narrow && side === "center" ? "bottom" : side}
      lastPress={lastPress}
      onGone={() => setHere(false)}
    />
  );
}
