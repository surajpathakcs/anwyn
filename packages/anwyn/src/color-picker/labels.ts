import { nameOf } from "./names";
import type { ColorPickerLabels } from "./types";

export const defaultLabels: ColorPickerLabels = {
  saturation: "Saturation",
  brightness: "Brightness",
  place: (saturation, brightness, name) => `Saturation ${saturation}%, brightness ${brightness}%, ${name}`,
  hue: "Hue",
  hueValue: (degrees, name) => `${degrees}°, ${name}`,
  opacity: "Opacity",
  swatches: "Swatches",
  eyedropper: "Take a colour from the screen",
  name: nameOf,
  grade: { AAA: "AAA", AA: "AA", large: "Large words only", low: "Hard to read" },
  unread: "That can't be read as a colour. Try one like #a8452f.",
  open: (label) => `Choose: ${label}`,
  required: "Please choose a colour.",
};
