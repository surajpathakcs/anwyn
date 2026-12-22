// Splits a label into the parts that roll. Pure.

const LATIN = /^[\p{Script=Latin}\p{Script=Common}]+$/u;

/** Its letters; or the whole label for scripts whose letters join up or reshape, such as Arabic and Devanagari. */
export const toLetters = (label: string): string[] => (LATIN.test(label) ? Array.from(label) : [label]);
