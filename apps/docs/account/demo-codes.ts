// The codes the pretend backend sends, and how it knows a sign-in is recent. Delete it with demo.ts.
import { happens, post, read, write } from "./demo-store";
import type { Result } from "./types";

type Fail = Extract<Result, { ok: false }>;

/** Emails a code. One made for a change of address doesn't sign anyone in. */
export function postCode(to: string, subject: string, isChange = false): void {
  const value = String(Math.floor(100_000 + Math.random() * 900_000));
  write({ code: { email: to, value, until: Date.now() + 10 * 60_000, tries: 0, isChange } });
  post(to, subject, { code: value });
}

/** Uses the code up, or says what's wrong with it. */
export function takeCode(email: string, code: string, isChange = false): Fail | null {
  const held = read().code;
  const isTheirs = held?.email === email && Boolean(held.isChange) === isChange;
  if (happens("expire") || !held || !isTheirs || held.until < Date.now()) {
    write({ code: null });
    return { ok: false, reason: "expired", errors: { code: "That code has run out. Send yourself a new one." } };
  }
  if (held.value === code) {
    write({ code: null });
    return null;
  }
  if (held.tries >= 4) {
    write({ code: null });
    return { ok: false, reason: "too-many", errors: { code: "That's five wrong tries. Send yourself a new code." } };
  }
  write({ code: { ...held, tries: held.tries + 1 } });
  return { ok: false, errors: { code: "That isn't the code we sent. Check the newest email." } };
}

export const stale = { ok: false, reason: "stale" } as const;
/** Whether they signed in too long ago to change how the account is opened. */
export const isStale = (): boolean => happens("stale") || Date.now() - read().signedIn > 15 * 60_000;
