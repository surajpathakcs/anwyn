// Whoever wrote the text isn't trusted, so an address has to be of a kind that can do no harm.
const SCHEME = /^([a-z][a-z\d+.-]*):/i;
const FINE = new Set(["http", "https", "mailto", "tel"]);

/** The address if it's safe to follow, or null. */
export function safeAddress(address: string): string | null {
  // Browsers skip these inside an address, so "java\nscript:" would get by.
  // eslint-disable-next-line no-control-regex -- they are what it's looking for
  const clean = address.replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028-\u202f\ufeff]/g, (char) =>
    char === " " ? "%20" : "",
  );
  const scheme = SCHEME.exec(clean)?.[1];
  return scheme === undefined || FINE.has(scheme.toLowerCase()) ? clean : null;
}

/** Whether it leads to another site. */
export const isAway = (href: string): boolean => /^(?:https?:|[\\/]{2})/i.test(href);
