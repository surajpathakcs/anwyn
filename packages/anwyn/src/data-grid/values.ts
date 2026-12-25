// What a cell holds, compared. Pure.
import type { GridValue } from "./types";

export const isEmpty = (value: GridValue): boolean => value === null || value === "";

/** Nothing is nothing, however an app writes it. */
export const same = (a: GridValue, b: GridValue): boolean =>
  a === b || (isEmpty(a) && isEmpty(b)) || (typeof a === "number" && typeof b === "number" && isNaN(a) && isNaN(b));

/** One name for a cell. A key may hold anything, so the two are kept apart by a sign nobody types. */
export const cellId = (key: string, column: string): string => `${key}\u0000${column}`;
