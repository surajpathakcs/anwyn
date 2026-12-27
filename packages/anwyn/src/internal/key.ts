/** A row's own id, as databases give them: text or a number. */
export type Key = string | number;

/** Inside, every key is text: that's what the page's own attributes hold. */
export const asText =
  <T>(keyOf: (item: T) => Key) =>
  (item: T): string =>
    String(keyOf(item));
