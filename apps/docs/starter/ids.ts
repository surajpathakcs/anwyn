/** Random, and unlike `crypto.randomUUID` it also works on a phone looking at your laptop over plain http. */
export const newId = (): string =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
