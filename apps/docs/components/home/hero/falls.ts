import type { Piece } from "./things";

/** Where a piece comes in, as a part of the width, how it's turned, and after how many seconds. */
export interface Fall {
  key: Piece;
  at: number;
  turn: number;
  after: number;
  /** Hides it where there isn't the room. */
  small?: string;
  /** Another place and turn for a low screen, where the tallest stay away and the rest have the floor. */
  low?: readonly [number, number];
  /** And for a phone or tablet, where the words come above the heap. */
  slim?: readonly [number, number];
}

/** Chosen from some thousands of tries for where they land, on eight sizes of screen. */
export const falls: readonly Fall[] = [
  { key: "calendar", at: 0.885, turn: 0.551, after: 0.1, slim: [0.671, 0.343], small: "max-sm:hidden" },
  { key: "money", at: 0.662, turn: 0.572, after: 0.3, low: [0.696, 0.081], small: "max-xl:hidden" },
  { key: "garden", at: 0.576, turn: -0.296, after: 0.55, slim: [0.34, 0.464], low: [0.441, -0.136] },
  {
    key: "booking",
    at: 0.385,
    turn: -0.6,
    after: 0.9,
    slim: [0.34, 0.151],
    low: [0.87, 0.554],
    small: "max-lg:hidden",
  },
  {
    key: "again",
    at: 0.671,
    turn: -0.6,
    after: 1.2,
    slim: [0.652, -0.37],
    low: [0.93, -0.462],
    small: "max-lg:hidden",
  },
  { key: "night", at: 0.858, turn: 0.366, after: 1.45, slim: [0.662, 0.002], low: [0.655, 0.367] },
  { key: "liquid", at: 0.443, turn: -0.106, after: 1.75, slim: [0.349, 0.311], low: [0.354, 0.433] },
  { key: "like", at: 0.667, turn: 0.476, after: 2, slim: [0.374, 0.556], low: [0.56, 0.4] },
];
