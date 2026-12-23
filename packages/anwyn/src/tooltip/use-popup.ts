// Ties a popup to the element that will hold it, for as long as that is mounted.
import { useEffect, useRef, type RefObject } from "react";
import { useLatest } from "../internal/ref";
import { createPopup, type Popup, type PopupOptions } from "./engine";

export function usePopup(options: PopupOptions): {
  box: RefObject<HTMLSpanElement | null>;
  popup: RefObject<Popup | null>;
} {
  const box = useRef<HTMLSpanElement>(null);
  const popup = useRef<Popup | null>(null);
  const latest = useLatest(options);

  useEffect(() => {
    if (!box.current) return;
    const made = createPopup(box.current, () => latest.current);
    popup.current = made;
    return () => {
      made.dispose();
      popup.current = null;
    };
  }, [latest]);

  return { box, popup };
}
