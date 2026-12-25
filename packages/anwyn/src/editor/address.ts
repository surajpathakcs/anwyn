// Which addresses a link may have. Pure.

const SAFE = /^(?:https?|mailto|tel):/i;
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
// Browsers leave these out of an address, so "java\nscript:" would run.
// eslint-disable-next-line no-control-regex -- it is these that have to go
const IGNORED = /[\u0000-\u0020\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g;

/** The address as it may be kept, or null. Those within a site ("/rooms", "#top") are fine. */
export function safeAddress(given: string): string | null {
  const bare = given.replace(IGNORED, "");
  // A space within it was meant, but not a line that was broken there.
  const full = given
    .replace(/[\t\n\r]/g, "")
    .trim()
    .replace(/\s/g, "%20")
    .replace(IGNORED, "");
  if (bare === "") return null;
  if (SAFE.test(bare)) return SAFE.test(full) ? full : bare;
  if (SCHEME.test(bare)) return null;
  // Nothing that could be read as a scheme once something else has decoded it.
  return /^[^/?#]*[:&\\]/.test(bare) ? null : full;
}

/** What someone typed as an address: "anwyn.com" and "ana@example.com" will do. Null if it can't be one. */
export function readAddress(typed: string): string | null {
  const text = typed.trim();
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(text)) return `mailto:${text}`;
  // "example.com:80" only looks as if it had a scheme.
  if (/^[^\s/?#@:]+\.[^\s/?#@:]{2,}(?::\d+)?(?:[/?#]\S*)?$/.test(text)) return safeAddress(`https://${text}`);
  if (/^localhost(?::\d+)?(?:\/\S*)?$/.test(text)) return safeAddress(`http://${text}`);
  return SAFE.test(text) || /^[/#?]/.test(text) ? safeAddress(text) : null;
}

/** Text that is one web address and nothing else, as when it's copied from the address bar. */
export const soleAddress = (text: string): string | null =>
  /^\s*https?:\/\/[^\s/]\S*\s*$/i.test(text) ? safeAddress(text) : null;
