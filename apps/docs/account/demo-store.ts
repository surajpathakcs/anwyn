// What the pretend backend holds, kept in this browser. Delete it with demo.ts.
import type { Billing, Device, Invite, Member, Passkey, Result, Session } from "./types";

/** Things that go wrong, to try. Each but `offline` happens once and switches itself off. */
export const mishaps = {
  offline: "The connection drops",
  expire: "The next code has run out",
  end: "The session ends",
  decline: "The card is declined",
  stale: "They signed in too long ago",
  password: "The next password is wrong",
  tries: "Too many wrong passwords",
  codes: "Too many codes are asked for",
  reset: "The next reset link is old",
} as const;
export type Mishap = keyof typeof mishaps;

export interface Mail {
  id: number;
  to: string;
  subject: string;
  /** The code in it, if there is one. */
  code?: string;
  /** The page it opens, if it has a link in it. */
  link?: string;
}
export interface Store {
  session: Session | null;
  members: Member[];
  invites: Invite[];
  billing: Billing | null;
  devices: Device[];
  mail: Mail | null;
  code: { email: string; value: string; until: number; tries: number; isChange?: boolean } | null;
  /** When they last signed in, in milliseconds. */
  signedIn: number;
  /** Scrambled passwords, by address. */
  passwords: Record<string, string>;
  /** By the id of whoever they sign in. */
  passkeys: Record<string, Passkey[]>;
  /** Links to choose a new password, by token. */
  resets: Record<string, { email: string; until: number; isUsed: boolean }>;
  /** Wrong passwords, by the address that was typed, whether or not it has an account. */
  tries: Record<string, { count: number; until: number }>;
  /** Everyone who has signed in before, so they get their account back. */
  known: Record<string, Session>;
  used: string[];
  on: Mishap[];
}

export const KEY = "account-demo";
export const DAY = 86_400_000;
export const iso = (from = 0): string => new Date(Date.now() + from).toISOString();
export const day = (from = 0): string => iso(from).slice(0, 10);

export const fresh = (): Store => ({
  session: null,
  members: [],
  invites: [],
  billing: null,
  devices: [
    { id: "this", name: "This browser", place: "Glasgow", seen: iso(), isThis: true },
    { id: "phone", name: "Safari on iPhone", place: "Glasgow", seen: iso(-3 * 3_600_000), isThis: false },
    { id: "old", name: "Chrome on Windows", place: "Leeds", seen: iso(-19 * DAY), isThis: false },
  ],
  mail: null,
  code: null,
  signedIn: 0,
  passwords: {},
  passkeys: {},
  resets: {},
  tries: {},
  known: {},
  used: [],
  on: [],
});

const empty = fresh();
let store: Store | null = null;
const listeners = new Set<() => void>();

/** What the pretend backend holds now. */
export function read(): Store {
  if (store) return store;
  try {
    const kept = localStorage.getItem(KEY);
    store = kept ? { ...fresh(), ...(JSON.parse(kept) as Partial<Store>) } : fresh();
  } catch {
    store = fresh();
  }
  return store;
}
export const readOnServer = (): Store => empty;
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function write(change: Partial<Store>): void {
  store = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Private windows may refuse. It works until the page closes.
  }
  for (const listener of listeners) listener();
}
export const reset = (): void => write(fresh());
export const setMishap = (name: Mishap, on: boolean): void =>
  write({
    on: on ? [...read().on.filter((other) => other !== name), name] : read().on.filter((other) => other !== name),
  });
/** Whether it was switched on. It's off afterwards. */
export function happens(name: Mishap): boolean {
  if (!read().on.includes(name)) return false;
  setMishap(name, false);
  return true;
}

let mails = 0;
export const post = (to: string, subject: string, more: Pick<Mail, "code" | "link"> = {}): void =>
  write({ mail: { id: Date.now() + ++mails, to, subject, ...more } });

/** Takes as long as a real one, and fails when there's no connection. */
export async function travel(time = 650): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, typeof window === "undefined" ? 0 : time));
  if (read().on.includes("offline")) throw new Error("No connection");
}
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const signedOut = { ok: false, reason: "signed-out" } as const;

/** Who is signed in, for a call that needs someone. */
export async function someone(time?: number): Promise<Session | null> {
  await travel(time);
  if (happens("end")) write({ session: null });
  return read().session;
}
export function enter(session: Session): Session {
  write({ session, known: { ...read().known, [session.user.email]: session } });
  return session;
}
/** Lets someone in: their own account if they have one, or a new one. */
export const signIn = (email: string, name = ""): Session => {
  write({ signedIn: Date.now() });
  return enter(read().known[email] ?? { user: { id: `u-${email}`, name, email }, company: null, role: "owner" });
};
export const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
