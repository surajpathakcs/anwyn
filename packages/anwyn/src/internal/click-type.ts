// What a click was made with. Before 18.2, Safari's click doesn't say; the press that came before it does.
import { useRef, type MouseEvent, type PointerEvent } from "react";

interface ClickType {
  onPointerDown: (event: PointerEvent) => void;
  /** "mouse", "touch" or "pen". Empty for a click without a press: a key's, or a screen reader's. */
  typeOf: (event: MouseEvent) => string;
}

/** Both go on the same element. */
export function useClickType(): ClickType {
  const pressed = useRef("");
  return {
    onPointerDown: (event) => {
      pressed.current = event.pointerType;
    },
    typeOf: ({ detail, nativeEvent }) =>
      (nativeEvent as Partial<globalThis.PointerEvent>).pointerType ?? (detail > 0 ? pressed.current : ""),
  };
}
