// Finds an event's elements by its id, which may hold any character. No React.

export const partsOf = (within: Element, id: string): HTMLElement[] =>
  Array.from(within.querySelectorAll<HTMLElement>("[data-id]")).filter((el) => el.dataset.id === id);

/** The part that's focused, and flown to. */
export const leadOf = (within: Element, id: string): HTMLElement | undefined =>
  partsOf(within, id).find((el) => el.dataset.stop !== undefined);

/** The one element inside that Tab reaches. */
export const activeIn = (within: Element): HTMLElement | null =>
  within.querySelector<HTMLElement>('[data-stop][tabindex="0"]');

export const isRtl = (el: Element): boolean => getComputedStyle(el).direction === "rtl";
