// A pretend backend, so the whole flow can be tried. It lives in this browser and forgets nothing until it's reset.
import { base } from "./base";
import { planOf, priceOf, trialDays } from "./plans";
import type { AccountApi, Billing, Device, Every, Invite, Member, PlanId, Result, Role, Session, Team } from "./types";

/** Things that go wrong, to try. Each but `offline` happens once and switches itself off. */
export const mishaps = {
  offline: "The connection drops",
  expire: "The next code has run out",
  end: "The session ends",
  decline: "The card is declined",
} as const;
export type Mishap = keyof typeof mishaps;

export interface Mail {
  id: number;
  to: string;
  subject: string;
  /** The code in it, if there is one. */
  code?: string;
}
export interface Store {
  session: Session | null;
  members: Member[];
  invites: Invite[];
  billing: Billing | null;
  devices: Device[];
  mail: Mail | null;
  code: { email: string; value: string; until: number; tries: number } | null;
  /** Everyone who has signed in before, so they get their account back. */
  known: Record<string, Session>;
  used: string[];
  on: Mishap[];
}

export const KEY = "account-demo";
const DAY = 86_400_000;
const iso = (from = 0): string => new Date(Date.now() + from).toISOString();
const day = (from = 0): string => iso(from).slice(0, 10);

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
function write(change: Partial<Store>): void {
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
function happens(name: Mishap): boolean {
  if (!read().on.includes(name)) return false;
  setMishap(name, false);
  return true;
}

let mails = 0;
const post = (to: string, subject: string, code?: string): void =>
  write({ mail: { id: Date.now() + ++mails, to, subject, code } });

/** Takes as long as a real one, and fails when there's no connection. */
async function travel(time = 650): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, typeof window === "undefined" ? 0 : time));
  if (read().on.includes("offline")) throw new Error("No connection");
}
const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const signedOut = { ok: false, reason: "signed-out" } as const;

/** Who is signed in, for a call that needs someone. */
async function someone(time?: number): Promise<Session | null> {
  await travel(time);
  if (happens("end")) write({ session: null });
  return read().session;
}
function enter(session: Session): Session {
  write({ session, known: { ...read().known, [session.user.email]: session } });
  return session;
}
const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);

export const colleagues = (): Member[] => [
  { id: "m2", name: "Isla Reid", email: "isla@farland.test", role: "admin", seen: iso(-2 * 3_600_000) },
  { id: "m3", name: "Tomas Berg", email: "tomas@farland.test", role: "member", seen: iso(-2 * DAY) },
];
const self = ({ user, role }: Session): Member => ({ ...user, role, seen: iso() });
const trial = (plan: PlanId = "team"): Billing => ({
  plan,
  every: "month",
  status: "trial",
  until: day(trialDays * DAY),
  card: null,
  invoices: [],
});

function team(session: Session): Team {
  const { members, invites, billing } = read();
  return { members: [self(session), ...members], invites, seats: planOf(billing?.plan ?? "team").seats };
}
const isLead = (role: Role): boolean => role !== "member";
const notAllowed = { ok: false, reason: "not-allowed", message: "Only an owner or an admin can do that." } as const;

/** The invites that can be opened: join?invite=… */
const invitations = {
  welcome: { company: "Northlight", by: "Isla Reid", role: "member", email: "", state: "open" },
  expired: { company: "Northlight", by: "Isla Reid", role: "member", email: "", state: "expired" },
  someone: { company: "Northlight", by: "Isla Reid", role: "admin", email: "robin@northlight.test", state: "open" },
} as const;

export const demo: AccountApi = {
  async getSession() {
    await travel(250);
    return read().session;
  },
  async sendCode({ email }) {
    await travel();
    const to = email.trim().toLowerCase();
    if (!isEmail(to)) return { ok: false, errors: { email: "That doesn't look like an email address" } };
    const value = String(Math.floor(100_000 + Math.random() * 900_000));
    write({ code: { email: to, value, until: Date.now() + 10 * 60_000, tries: 0 } });
    post(to, "Your code to sign in", value);
    return ok({ again: 30 });
  },
  async checkCode({ email, code }) {
    await travel(800);
    const to = email.trim().toLowerCase();
    const held = read().code;
    if (happens("expire") || !held || held.email !== to || held.until < Date.now()) {
      write({ code: null });
      return { ok: false, reason: "expired", errors: { code: "That code has run out. Send yourself a new one." } };
    }
    if (held.tries >= 4 && held.value !== code) {
      write({ code: null });
      return { ok: false, reason: "too-many", errors: { code: "That's five wrong tries. Send yourself a new code." } };
    }
    if (held.value !== code) {
      write({ code: { ...held, tries: held.tries + 1 } });
      return { ok: false, errors: { code: "That isn't the code we sent. Check the newest email." } };
    }
    write({ code: null });
    return ok(
      enter(read().known[to] ?? { user: { id: `u-${to}`, name: "", email: to }, company: null, role: "owner" }),
    );
  },
  async continueWith({ way }) {
    await travel(900);
    const email = way === "google" ? "robin@gmail.test" : "robin@passkey.test";
    const name = way === "google" ? "Robin Hale" : "";
    enter(read().known[email] ?? { user: { id: `u-${email}`, name, email }, company: null, role: "owner" });
    return ok({});
  },
  async addPasskey() {
    return (await someone(900)) ? ok(undefined) : signedOut;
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
    if (email.trim().toLowerCase() !== session.user.email) {
      return { ok: false, errors: { email: "That isn't the address of this account" } };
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

  async getTeam() {
    const session = await someone(450);
    return session ? ok(team(session)) : signedOut;
  },
  async invite({ emails, role }) {
    const session = await someone(900);
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    const errors: Record<string, string> = {};
    const now = team(session);
    let room = now.seats - now.members.length - now.invites.length;
    const sent: Invite[] = [];
    for (const raw of new Set(emails.map((email) => email.trim().toLowerCase()))) {
      if (!isEmail(raw)) errors[raw] = "isn't an email address";
      else if (now.members.some(({ email }) => email === raw)) errors[raw] = "is already in the team";
      else if (now.invites.some(({ email }) => email === raw)) errors[raw] = "already has an invite";
      else if (room < 1) errors[raw] = "is one more than your plan has room for";
      else {
        room--;
        sent.push({ id: `i-${raw}`, email: raw, role, sent: iso(), expires: iso(7 * DAY) });
      }
    }
    if (sent.length > 0) {
      write({ invites: [...now.invites, ...sent] });
      post(sent[0].email, `${session.user.name || "Someone"} invited you to ${session.company?.name ?? "Farland"}`);
    }
    return Object.keys(errors).length > 0 ? { ok: false, errors } : ok(team(session));
  },
  async resendInvite({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    write({
      invites: read().invites.map((one) => (one.id === id ? { ...one, sent: iso(), expires: iso(7 * DAY) } : one)),
    });
    return ok(team(session));
  },
  async cancelInvite({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    write({ invites: read().invites.filter((one) => one.id !== id) });
    return ok(team(session));
  },
  async changeRole({ id, role }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    if (id === session.user.id)
      return { ok: false, message: "A team needs an owner. Make someone else the owner first." };
    write({ members: read().members.map((one) => (one.id === id ? { ...one, role } : one)) });
    return ok(team(session));
  },
  async removeMember({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    write({ members: read().members.filter((one) => one.id !== id) });
    return ok(team(session));
  },
  async getInvitation({ token }) {
    await travel(400);
    if (!(token in invitations)) return null;
    const invitation = invitations[token as keyof typeof invitations];
    const state = read().used.includes(token) ? "used" : invitation.state;
    return { ...invitation, state };
  },
  async acceptInvitation({ token }) {
    const session = await someone(800);
    if (!session) return signedOut;
    const invitation = invitations[token as keyof typeof invitations] as
      (typeof invitations)[keyof typeof invitations] | undefined;
    if (!invitation || invitation.state === "expired")
      return { ok: false, reason: "expired", message: "This invite has run out." };
    if (read().used.includes(token)) return { ok: false, reason: "used", message: "This invite has been used." };
    if (invitation.email && invitation.email !== session.user.email) {
      return { ok: false, reason: "wrong-account", message: `This invite is for ${invitation.email}.` };
    }
    const billing: Billing = { ...trial(), status: "active", until: day(21 * DAY), card: visa };
    write({ used: [...read().used, token], members: colleagues(), invites: [], billing });
    return ok(enter({ ...session, company: { id: "c2", name: invitation.company }, role: invitation.role }));
  },

  async getBilling() {
    if (!(await someone(450))) return signedOut;
    return ok(read().billing ?? trial());
  },
  async changePlan({ plan, every }) {
    const session = await someone(700);
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    const { members, invites } = team(session);
    const taken = members.length + invites.length;
    if (planOf(plan).seats < taken) {
      return {
        ok: false,
        message: `${planOf(plan).name} has room for ${String(planOf(plan).seats)}, and you are ${String(taken)}.`,
      };
    }
    const now = read().billing ?? trial();
    if (now.status === "trial" || now.status === "ended" || !now.card) {
      return ok({ to: `${base}/pay?plan=${plan}&every=${every}` });
    }
    write({ billing: { ...now, plan, every, status: "active" } });
    return ok({});
  },
  async changeCard() {
    const now = read().billing ?? trial();
    if (!(await someone())) return signedOut;
    return ok({ to: `${base}/pay?plan=${now.plan}&every=${now.every}&card` });
  },
  async cancelPlan() {
    if (!(await someone(800))) return signedOut;
    write({ billing: { ...(read().billing ?? trial()), status: "ending" } });
    return ok(read().billing ?? trial());
  },
  async resumePlan() {
    if (!(await someone())) return signedOut;
    const now = read().billing ?? trial();
    write({ billing: { ...now, status: now.card ? "active" : "trial" } });
    return ok(read().billing ?? now);
  },
};

export const visa = { brand: "Visa", last4: "4242", expires: "08/29" };

/** What the pretend payment page does. With a real service this happens on its own page, and it tells your server. */
export async function pretendToPay(ask: { plan: PlanId; every: Every; cardOnly: boolean }): Promise<Result> {
  await travel(1400);
  const now = read().billing ?? trial();
  if (happens("decline")) {
    return {
      ok: false,
      message: "Your bank said no to this card. Nothing was taken. Try another card, or ask your bank.",
    };
  }
  const paid = {
    id: `F-${String(1042 + now.invoices.length)}`,
    day: day(),
    amount: priceOf(ask.plan, ask.every),
    status: "paid",
    url: "#invoice",
  } as const;
  write({
    billing: {
      plan: ask.plan,
      every: ask.every,
      status: ask.cardOnly && now.status === "trial" ? "trial" : "active",
      until: ask.cardOnly && now.status !== "past-due" ? now.until : day((ask.every === "year" ? 365 : 30) * DAY),
      card: visa,
      invoices: ask.cardOnly
        ? now.invoices.map((one) => ({ ...one, status: "paid" as const }))
        : [paid, ...now.invoices],
    },
  });
  return ok(undefined);
}
/** Puts the plan in the state a failed renewal leaves it in. */
export function failRenewal(): void {
  const now = read().billing ?? trial();
  const failed = {
    id: `F-${String(1042 + now.invoices.length)}`,
    day: day(),
    amount: priceOf(now.plan, now.every),
    status: "failed",
    url: "#invoice",
  } as const;
  write({
    billing: { ...now, status: "past-due", until: day(7 * DAY), card: visa, invoices: [failed, ...now.invoices] },
  });
}
