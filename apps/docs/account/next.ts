// A link into your product survives signing in: the sign-in page gets it as ?next=, and sends people there afterwards.
import { base, inside } from "./base";

/** Dots, slashes, percent signs and control characters in disguise. No honest path needs them. */
const hidden = /%(?:2e|2f|5c|25|7f|[01][\da-f])/i;

/**
 * Where to go after signing in: the page they were after, if it's one of your own under `within`, or else its first.
 * Anyone can write a link with ?next= in it, so what's there is never trusted.
 */
export function whereNext(next: string | null, within = inside): string {
  if (!next?.startsWith("/") || next.length > 2000 || /[\\\s\p{Cc}]/u.test(next)) return within;
  const [path] = next.split(/[?#]/);
  if (path.includes("//") || hidden.test(path)) return within;
  // Read the way a browser will, so "/app/../" can't climb out.
  const { pathname, search } = new URL(next, "http://here");
  return pathname === within || pathname.startsWith(`${within}/`) ? pathname + search : within;
}

/** The sign-in page, for someone who was after `path`. */
export const signInFor = (path: string): string => `${base}?next=${encodeURIComponent(path)}`;
