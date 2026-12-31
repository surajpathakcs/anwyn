// A pretend backend, so the whole flow can be tried. It lives in this browser and forgets nothing until it's reset.
import { demoBilling, trial } from "./demo-billing";
import { isStale, postCode, stale, takeCode } from "./demo-codes";
import { demoPasswords } from "./demo-passwords";
import {
  enter,
  fresh,
  happens,
  isEmail,
  iso,
  ok,
  post,
  read,
  signedOut,
  signIn,
  someone,
  travel,
  write,
} from "./demo-store";
import { demoTeam } from "./demo-team";
import type { AccountApi, Passkey } from "./types";

export { failRenewal, pretendToPay, visa } from "./demo-billing";
export { fresh, KEY, mishaps, read, readOnServer, reset, setMishap, subscribe } from "./demo-store";
export type { Mail, Mishap, Store } from "./demo-store";
export { colleagues } from "./demo-team";

const passkeysOf = (user: string): Passkey[] => (read().passkeys[user] as Passkey[] | undefined) ?? [];
function keepPasskey(user: string, name: string): void {
  // Not `crypto.randomUUID`: a phone looking at your laptop over plain http doesn't have it.
  const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
  const one = { id, name, added: iso() };
  write({ passkeys: { ...read().passkeys, [user]: [...passkeysOf(user), one] } });
}

export const demo: AccountApi = {
  async getSession() {
    await travel(250);
    return read().session;
  },
  async sendCode({ email }) {
    await travel();
    const to = email.trim().toLowerCase();
    if (!isEmail(to)) return { ok: false, errors: { email: "That doesn't look like an email address" } };
    if (happens("codes")) {
      return { ok: false, reason: "too-many", message: "That's a lot of codes. Use the newest, or wait an hour." };
    }
    postCode(to, "Your code to sign in");
    return ok({ again: 30 });
  },
  async checkCode({ email, code }) {
    await travel(800);
    const to = email.trim().toLowerCase();
    return takeCode(to, code) ?? ok(signIn(to));
  },
  ...demoPasswords,
  async continueWith({ way }) {
    await travel(900);
    const email = way === "google" ? "robin@gmail.test" : "robin@passkey.test";
    const name = way === "google" ? "Robin Hale" : "";
    const { user } = signIn(email, name);
    if (way === "passkey" && passkeysOf(user.id).length === 0) keepPasskey(user.id, "iCloud Keychain");
    return ok({});
  },
  async addPasskey() {
    const session = await someone(900);
    if (!session) return signedOut;
    if (isStale()) return stale;
    keepPasskey(session.user.id, "This browser");
    post(session.user.email, "Your account has a new passkey");
    return ok(undefined);
  },
  async listPasskeys() {
    const session = await someone(400);
    return session ? ok(passkeysOf(session.user.id)) : signedOut;
  },
  async removePasskey({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    if (isStale()) return stale;
    const { user } = session;
    const left = passkeysOf(user.id).filter((one) => one.id !== id);
    write({ passkeys: { ...read().passkeys, [user.id]: left } });
    post(user.email, "A passkey was removed");
    return ok(left);
  },
  async signOut() {
    await travel(300);
    write({ session: null });
    return ok(undefined);
  },

  async saveProfile({ name }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!name.trim()) return { ok: false, errors: { name: "Please tell us your name" } };
    return ok(enter({ ...session, user: { ...session.user, name: name.trim() } }));
  },
  async createCompany({ name }) {
    const session = await someone();
    if (!session) return signedOut;
    const wanted = name.trim();
    if (!wanted) return { ok: false, errors: { company: "Please give it a name" } };
    if (wanted.toLowerCase() === "northlight") {
      return { ok: false, errors: { company: "Northlight is already here. Ask them for an invite." } };
    }
    write({ members: [], invites: [], billing: trial() });
    return ok(enter({ ...session, company: { id: "c1", name: wanted }, role: "owner" }));
  },
  async deleteAccount({ email }) {
    const session = await someone(1100);
    if (!session) return signedOut;
    if (isStale()) return stale;
    if (email.trim().toLowerCase() !== session.user.email) {
      return { ok: false, errors: { email: "That isn't the address of this account" } };
    }
    const { members } = read();
    if (session.role === "owner" && members.length > 0 && members.every(({ role }) => role !== "owner")) {
      return { ok: false, message: "Others are still in your company. Make one of them the owner first." };
    }
    write(fresh());
    return ok(undefined);
  },
  async listDevices() {
    return (await someone(400)) ? ok(read().devices) : signedOut;
  },
  async signOutDevice({ id }) {
    if (!(await someone())) return signedOut;
    write({ devices: read().devices.filter((device) => device.isThis || (id !== "others" && device.id !== id)) });
    return ok(read().devices);
  },

  ...demoTeam,
  ...demoBilling,
};
