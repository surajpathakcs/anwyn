// Remembers a press, so that a focus moved by script shows no ring until a key is used.
import type { SyntheticEvent } from "react";

export const pressRing = {
  onPointerDownCapture: (event: SyntheticEvent): void => {
    event.currentTarget.setAttribute("data-anwyn-pointed", "");
  },
  onKeyDownCapture: (event: SyntheticEvent): void => {
    event.currentTarget.removeAttribute("data-anwyn-pointed");
  },
};
