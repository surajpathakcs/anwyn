// The pretend backend's people and invites. Delete it with demo.ts.
import { product } from "./base";
import { isPaidFor, trial, visa } from "./demo-billing";
import { DAY, day, enter, isEmail, iso, ok, post, read, signedOut, someone, travel, write } from "./demo-store";
import { planOf } from "./plans";
import type { AccountApi, Billing, Invite, Member, Role, Session, Team } from "./types";

export const colleagues = (): Member[] => [
  { id: "m2", name: "Isla Reid", email: "isla@farland.test", role: "admin", seen: iso(-2 * 3_600_000) },
  { id: "m3", name: "Tomas Berg", email: "tomas@farland.test", role: "member", seen: iso(-2 * DAY) },
];
const self = ({ user, role }: Session): Member => ({ ...user, role, seen: iso() });
function team(session: Session): Team {
  const { members, invites, billing } = read();
  return { members: [self(session), ...members], invites, seats: planOf(billing?.plan ?? "team").seats };
}
const isLead = (role: Role): boolean => role !== "member";
const notAllowed = { ok: false, reason: "not-allowed", message: "Only an owner or an admin can do that." } as const;
const ownersOnly = {
  ok: false,
  reason: "not-allowed",
  message: "Only an owner can make someone else an owner.",
} as const;
const isOwner = (id: string): boolean => read().members.some((one) => one.id === id && one.role === "owner");
const notPaid = {
  ok: false,
  message: "Your plan isn't paid for just now. Once it is, you can add people.",
} as const;

/** The invites that can be opened: join?invite=… */
const invitations = {
  welcome: { company: "Northlight", by: "Isla Reid", role: "member", email: "", state: "open" },
  expired: { company: "Northlight", by: "Isla Reid", role: "member", email: "", state: "expired" },
  someone: { company: "Northlight", by: "Isla Reid", role: "admin", email: "robin@northlight.test", state: "open" },
} as const;

export const demoTeam = {
  async getTeam() {
    const session = await someone(450);
    return session ? ok(team(session)) : signedOut;
  },
  async invite({ emails, role }) {
    const session = await someone(900);
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    const errors: Record<string, string> = {};
    if (!isPaidFor()) return notPaid;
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
      post(sent[0].email, `${session.user.name || "Someone"} invited you to ${session.company?.name ?? product.name}`);
    }
    return Object.keys(errors).length > 0 ? { ok: false, errors } : ok(team(session));
  },
  async resendInvite({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    if (!isPaidFor()) return notPaid;
    write({
      invites: read().invites.map((one) => (one.id === id ? { ...one, sent: iso(), expires: iso(7 * DAY) } : one)),
    });
    return ok(team(session));
  },
  async cancelInvite({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    write({ invites: read().invites.filter((one) => one.id !== id) });
    return ok(team(session));
  },
  async changeRole({ id, role }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    if (id === session.user.id)
      return { ok: false, message: "A team needs an owner. Make someone else the owner first." };
    if (session.role !== "owner" && (role === "owner" || isOwner(id))) return ownersOnly;
    write({ members: read().members.map((one) => (one.id === id ? { ...one, role } : one)) });
    return ok(team(session));
  },
  async removeMember({ id }) {
    const session = await someone();
    if (!session) return signedOut;
    if (!isLead(session.role)) return notAllowed;
    if (session.role !== "owner" && isOwner(id)) return notAllowed;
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
} satisfies Partial<AccountApi>;
