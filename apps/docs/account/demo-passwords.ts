// The pretend backend's passwords and change of address. Delete it with demo.ts.
import { base, product, ways } from "./base";
import { isStale, postCode, stale, takeCode } from "./demo-codes";
import { enter, happens, isEmail, ok, post, read, signedOut, signIn, someone, travel, write } from "./demo-store";
import { passwordProblem } from "./password";
import type { AccountApi, Result, Session } from "./types";

const HOUR = 3_600_000;
const tidy = (email: string): string => email.trim().toLowerCase();
const off = { ok: false, reason: "not-allowed", message: "Passwords aren't used here. Sign in with a code." } as const;
const tooMany = {
  ok: false,
  reason: "too-many",
  message: "That's too many tries. Get in with a code instead, or wait an hour.",
} as const;

/** So that what you type isn't kept, even here. A real server needs a slow hash, such as scrypt or Argon2. */
function scramble(password: string): string {
  let hash = 0x811c9dc5;
  for (const letter of password.normalize("NFKC")) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 0x01000193);
  return (hash >>> 0).toString(36);
}

/** Counts a wrong password against the address. Ten in an hour and only a code gets in. */
function isLocked(email: string): boolean {
  if (happens("tries")) write({ tries: { ...read().tries, [email]: { count: 10, until: Date.now() + HOUR } } });
  const held = read().tries[email] as { count: number; until: number } | undefined;
  return held !== undefined && held.count >= 10 && held.until > Date.now();
}
function countTry(email: string): void {
  const held = read().tries[email] as { count: number; until: number } | undefined;
  const count = held && held.until > Date.now() ? held.count + 1 : 1;
  write({ tries: { ...read().tries, [email]: { count, until: Date.now() + HOUR } } });
}
const without = <T>(from: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(from).filter(([name]) => name !== key));

/** Saves a password, and links sent earlier stop working. One that replaces another signs out every other device. */
function keepPassword(account: Session, password: string, isFirst = false): void {
  const { passwords, resets, devices, tries, known } = read();
  const { email } = account.user;
  write({
    passwords: { ...passwords, [email]: scramble(password) },
    resets: endResets(resets, email),
    devices: devices.filter(({ isThis }) => isThis || isFirst),
    tries: without(tries, email),
    known: { ...known, [email]: { ...account, user: { ...account.user, hasPassword: true } } },
  });
}
type Resets = ReturnType<typeof read>["resets"];
const endResets = (resets: Resets, email: string): Resets =>
  Object.fromEntries(
    Object.entries(resets).map(([key, one]) => [key, one.email === email ? { ...one, isUsed: true } : one]),
  );

/** The link, if it still works, or what's wrong with it. */
function findReset(token: string): Result<{ email: string }> {
  if (token === "expired") return { ok: false, reason: "expired" };
  if (token === "used") return { ok: false, reason: "used" };
  const held = read().resets[token] as Resets[string] | undefined;
  if (!held) return { ok: false, message: "We don't know this link." };
  if (held.isUsed) return { ok: false, reason: "used" };
  if (held.until < Date.now()) return { ok: false, reason: "expired" };
  return ok({ email: held.email });
}

export const demoPasswords = {
  async checkPassword({ email, password }) {
    await travel(800);
    const to = tidy(email);
    if (!ways.password) return off;
    if (isLocked(to)) return tooMany;
    const held = read().passwords[to] as string | undefined;
    if (happens("password") || held !== scramble(password)) {
      countTry(to);
      return { ok: false, errors: { password: "That address and password don't go together" } };
    }
    write({ tries: without(read().tries, to) });
    return ok(signIn(to));
  },
  async sendReset({ email }) {
    await travel();
    const to = tidy(email);
    if (!ways.password) return off;
    if (!isEmail(to)) return { ok: false, errors: { email: "That doesn't look like an email address" } };
    if (!(to in read().known)) {
      post(to, `No ${product.name} account uses this address. You can make one with a code.`);
      return ok({ again: 30 });
    }
    const token = crypto.getRandomValues(new Uint32Array(3)).join("");
    const until = Date.now() + (happens("reset") ? -1 : HOUR / 2);
    write({ resets: { ...read().resets, [token]: { email: to, until, isUsed: false } } });
    post(to, "Choose a new password", { link: `${base}/reset?token=${token}` });
    return ok({ again: 30 });
  },
  async openReset({ token }) {
    await travel(400);
    return ways.password ? findReset(token) : off;
  },
  async resetPassword({ token, password }) {
    await travel(1000);
    if (!ways.password) return off;
    const found = findReset(token);
    if (!found.ok) return found;
    const { email } = found.data;
    const problem = passwordProblem(password, email);
    if (problem) return { ok: false, errors: { password: problem } };
    keepPassword(read().known[email], password);
    post(email, "Your password was changed, and other devices signed out");
    return ok(signIn(email));
  },
  async savePassword({ current, password }) {
    const session = await someone(900);
    if (!session) return signedOut;
    if (!ways.password) return off;
    const { email } = session.user;
    const held = read().passwords[email] as string | undefined;
    if (held === undefined) {
      if (isStale()) return stale;
    } else {
      if (!current) return { ok: false, errors: { current: "Type the password you have now" } };
      if (isLocked(email)) return { ...tooMany, message: "That's too many tries. Ask for a link by email instead." };
      if (happens("password") || held !== scramble(current)) {
        countTry(email);
        return { ok: false, errors: { current: "That isn't your password" } };
      }
    }
    const problem = passwordProblem(password, email);
    if (problem) return { ok: false, errors: { password: problem } };
    keepPassword(session, password, held === undefined);
    post(email, held === undefined ? "Your account has a password now" : "Your password was changed");
    return ok(enter(read().known[email]));
  },

  async sendEmailChange({ email }) {
    const session = await someone();
    if (!session) return signedOut;
    const to = tidy(email);
    if (!isEmail(to)) return { ok: false, errors: { email: "That doesn't look like an email address" } };
    if (to === session.user.email) return { ok: false, errors: { email: "That's the address you have now" } };
    if (isStale()) return stale;
    // The screens can't say it's taken, or anyone could ask who has an account. The person who has it is told.
    if (to in read().known) post(to, "Someone tried to move an account here, but you already have one");
    else postCode(to, "Your code to change your address", true);
    return ok({ again: 30 });
  },
  async changeEmail({ email, code }) {
    const session = await someone(800);
    if (!session) return signedOut;
    const to = tidy(email);
    const wrong = takeCode(to, code, true);
    if (wrong) return wrong;
    const from = session.user.email;
    const { known, passwords, resets } = read();
    if (to in known) return { ok: false, message: "That address has an account of its own now." };
    write({
      known: without(known, from),
      passwords: from in passwords ? { ...without(passwords, from), [to]: passwords[from] } : passwords,
      resets: endResets(resets, from),
    });
    const moved: Session = enter({ ...session, user: { ...session.user, email: to } });
    post(from, "Your account has moved to another address");
    return ok(moved);
  },
} satisfies Partial<AccountApi>;
