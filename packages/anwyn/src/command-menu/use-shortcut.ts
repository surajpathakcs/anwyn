import { useEffect } from "react";
import { useLatest } from "../internal/ref";

/** Calls back when `key` is pressed with Ctrl or ⌘, anywhere in the page. */
export function useShortcut(key: string | null, onPress: () => void): void {
  const press = useLatest(onPress);
  useEffect(() => {
    if (key === null) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      const held = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (!held || event.repeat || event.key.toLowerCase() !== key.toLowerCase()) return;
      event.preventDefault();
      press.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [key, press]);
}
