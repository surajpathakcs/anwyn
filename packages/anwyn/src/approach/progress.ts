// How far the approach has come, from where the section is in the window.
import { clamp } from "../internal/math";

/** From here on the words are to be seen. The stylesheet starts them rising at the same number. */
export const SHOWN = 0.8;

/** 0 as the section's top meets the window's, 1 after `distance` more pixels. No distance counts as arrived. */
export const progressAt = (top: number, distance: number): number => (distance > 0 ? clamp((0 - top) / distance) : 1);
