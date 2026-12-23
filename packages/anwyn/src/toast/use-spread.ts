// Whether the messages are spread out: while they're pointed at, focused, or touched.
import { useEffect, useState, type RefObject } from "react";

/** `any` is whether there are messages. Without them there's nothing to stay spread for. */
export function useSpread(root: RefObject<HTMLElement | null>, any: boolean): boolean {
  const [spread, setSpread] = useState(false);
  if (spread && !any) setSpread(false);

  useEffect(() => {
    const el = root.current;
    if (!el || !any) return;
    const inside = (target: EventTarget | null): boolean => target instanceof Node && el.contains(target);
    const onPointer = (event: PointerEvent): void => {
      // A finger has no way to hover: a touch spreads them, and one elsewhere stacks them again.
      if (event.type === "pointerdown" || event.pointerType === "mouse") setSpread(inside(event.target));
    };
    const onFocus = (event: FocusEvent): void => {
      if (inside(event.target) || inside(event.relatedTarget)) setSpread(inside(event.target));
    };
    document.addEventListener("pointerover", onPointer);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerover", onPointer);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [root, any]);

  return spread;
}
