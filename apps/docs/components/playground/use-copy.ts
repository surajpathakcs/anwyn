import { useCallback, useEffect, useRef, useState } from "react";

const SHOWN_MS = 2000;

/** Copies text, and says for a moment how that went. */
export function useCopy(): { status: "idle" | "copied" | "failed"; copy: (text: string) => void } {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback((text: string) => {
    const show = (next: "copied" | "failed"): void => {
      clearTimeout(timer.current);
      setStatus(next);
      timer.current = setTimeout(() => setStatus("idle"), SHOWN_MS);
    };
    // Browsers leave out navigator.clipboard on pages served without https, such as a phone on the local network.
    if (!navigator.clipboard) show("failed");
    else
      navigator.clipboard.writeText(text).then(
        () => show("copied"),
        () => show("failed"),
      );
  }, []);

  return { status, copy };
}
