import { useEffect, useRef, type ReactElement } from "react";
import { useHydrated } from "../internal/hydrated";
import { parse } from "./spelling";
import type { ColourState } from "./use-colour";

interface Dropper {
  open: (options: { signal: AbortSignal }) => Promise<{ sRGBHex: string }>;
}
declare global {
  interface Window {
    /** Chromium's own. Not in the types yet. */
    EyeDropper?: new () => Dropper;
  }
}

/** Takes a colour from anywhere on the screen. Only where the browser can do that. */
export function Eyedropper({
  state,
  label,
  disabled,
}: {
  state: ColourState;
  label: string;
  disabled: boolean;
}): ReactElement | null {
  const isHydrated = useHydrated();
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  if (!isHydrated || !window.EyeDropper) return null;

  const pick = async (): Promise<void> => {
    if (!window.EyeDropper) return;
    stop.current?.abort();
    const { signal } = (stop.current = new AbortController());
    try {
      const { sRGBHex } = await new window.EyeDropper().open({ signal });
      const found = parse(sRGBHex);
      if (found && !signal.aborted) state.choose({ ...found, a: state.colour.a });
    } catch {
      // The visitor thought better of it.
    }
  };

  return (
    <button
      type="button"
      className="anwyn-color-dropper"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => void pick()}
    >
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <path d="m13 7 4 4M14.5 8.5 7 16l-2.5.8L4 20l3.2-.5L8 17l7.5-7.5M11.8 5.8l6.4 6.4M15 7l1.9-1.9a1.45 1.45 0 0 1 2 2L17 9" />
      </svg>
    </button>
  );
}
