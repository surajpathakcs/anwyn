// Answers the screens, on your server. One address takes every call, and each looks up for itself who is asking.
import type {
  AccountApi,
  Company,
  Device,
  Invitation,
  Invite,
  Member,
  PlanId,
  Reason,
  Result,
  Role,
  Session,
  Team,
} from "@/account/types";
import { planOf } from "@/account/plans";
import { auth } from "./auth";
import { billingOf, changeCard, changePlan, isEvery, isPlan, setEnding } from "./billing";

type Fail = Extract<Result, { ok: false }>;
interface Answer {
  data: unknown;
  /** Better Auth's name for what went wrong, "" when nothing did. */
  code: string;
}

const signedOut: Fail = { ok: false, reason: "signed-out" };
const notAllowed: Fail = { ok: false, reason: "not-allowed", message: "Only an owner or an admin can do that." };
const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const fail = (message: string, reason?: Reason): Fail => ({ ok: false, message, reason });

const messages: Record<string, Fail> = {
  UNAUTHORIZED: signedOut,
  SESSION_EXPIRED: signedOut,
  NOT_FOUND: fail("That isn't there any more."),
  TOO_MANY_REQUESTS: fail("That's a lot of tries. Wait a minute, then try again.", "too-many"),
  NO_ROOM: fail("Your plan has no room for more people."),
  NEEDS_OWNER: fail("Others are still in your company. Make one of them the owner first."),
  YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER: fail(
    "A team needs an owner. Make someone else the owner first.",
  ),
  YOU_CANNOT_LEAVE_THE_ORGANIZATION_WITHOUT_AN_OWNER: fail("A team needs an owner. Make someone else the owner first."),
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: fail("This invite is for another address.", "wrong-account"),
  INVITATION_NOT_FOUND: fail("This invite has run out.", "expired"),
  ORGANIZATION_MEMBERSHIP_LIMIT_REACHED: fail("Their plan has no room for more people. Ask them to make some."),
};
function failure(code: string): Fail {
  if (code.startsWith("YOU_ARE_NOT_ALLOWED")) return notAllowed;
  const known = messages[code] as Fail | undefined;
  if (known) return known;
  console.error(`Better Auth said ${code}`);
  return fail("That didn't work. Please try again.");
}

const text = (value: unknown, most: number): string => (typeof value === "string" ? value.trim().slice(0, most) : "");
const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const roleOf = (role: string): Role => (role === "owner" || role === "admin" ? role : "member");
const iso = (time: Date | string): string => new Date(time).toISOString();

/** One call from the browser: who asks, and the cookies to send back. */
class Visit {
  readonly cookies: string[] = [];
  private readonly headers: Headers;

  constructor(request: Request) {
    this.headers = new Headers(request.headers);
    this.headers.delete("content-length");
    this.headers.set("content-type", "application/json");
  }

  /** Goes through Better Auth's front door, so its limits and its checks of where a request came from hold. */
  async go(path: string, body?: object): Promise<Answer> {
    const url = `${(await auth.$context).baseURL}${path}`;
    const init = body ? { method: "POST", body: JSON.stringify(body) } : { method: "GET" };
    const answer = await auth.handler(new Request(url, { ...init, headers: this.headers }));
    this.remember(answer.headers.getSetCookie());
    const data = (await answer.json().catch(() => null)) as { code?: string } | null;
    if (answer.ok) return { data, code: "" };
    const byStatus: Record<number, string> = { 401: "UNAUTHORIZED", 429: "TOO_MANY_REQUESTS" };
    return { data: null, code: byStatus[answer.status] ?? data?.code ?? `HTTP_${String(answer.status)}` };
  }

  /** So what follows in this same call is made by whoever has just signed in. */
  private remember(set: string[]): void {
    if (set.length === 0) return;
    this.cookies.push(...set);
    const jar = new Map((this.headers.get("cookie") ?? "").split("; ").map((pair) => [pair.split("=")[0], pair]));
    for (const cookie of set) jar.set(cookie.split("=")[0], cookie.split(";")[0]);
    this.headers.set("cookie", [...jar.values()].filter(Boolean).join("; "));
  }

  async session(): Promise<(Session & { sessionId: string }) | null> {
    const found = await auth.api.getSession({ headers: this.headers });
    if (!found) return null;
    const { user, session } = found;
    const { adapter } = await auth.$context;
    const id = session.activeOrganizationId;
    const member = id
      ? await adapter.findOne<{ role: string }>({
          model: "member",
          where: [
            { field: "organizationId", value: id },
            { field: "userId", value: user.id },
          ],
        })
      : null;
    const company = member
      ? await adapter.findOne<Company>({ model: "organization", where: [{ field: "id", value: id ?? "" }] })
      : null;
    return {
      user: { id: user.id, name: user.name, email: user.email },
      company: company && { id: company.id, name: company.name },
      role: member ? roleOf(member.role) : "owner",
      sessionId: session.id,
    };
  }
}

const plain = ({ user, company, role }: Session): Session => ({ user, company, role });
async function current(visit: Visit): Promise<Result<Session>> {
  const session = await visit.session();
  return session ? ok(plain(session)) : signedOut;
}

type InCompany = Session & { company: Company; sessionId: string };
/** Whoever asks, if they're in a company, and lead it when `lead` is set. */
async function inCompany(visit: Visit, lead = false): Promise<InCompany | Fail> {
  const session = await visit.session();
  if (!session) return signedOut;
  if (!session.company) return fail("Make a company first.");
  if (lead && session.role === "member") return notAllowed;
  return { ...session, company: session.company };
}
const isFail = (value: InCompany | Fail): value is Fail => "ok" in value;

async function teamOf(company: string): Promise<Team> {
  const { adapter } = await auth.$context;
  const where = [{ field: "organizationId", value: company }];
  const members = await adapter.findMany<{ id: string; userId: string; role: string; createdAt: Date }>({
    model: "member",
    where,
  });
  const people = members.map(async ({ userId, role, createdAt }): Promise<Member | null> => {
    const byUser = [{ field: "userId", value: userId }];
    const [user, seen] = await Promise.all([
      adapter.findOne<Member>({ model: "user", where: [{ field: "id", value: userId }] }),
      adapter.findMany<{ updatedAt: Date }>({
        model: "session",
        where: byUser,
        sortBy: { field: "updatedAt", direction: "desc" },
        limit: 1,
      }),
    ]);
    const last = seen.at(0)?.updatedAt ?? createdAt;
    return user && { id: user.id, name: user.name, email: user.email, role: roleOf(role), seen: iso(last) };
  });
  const invites = await adapter.findMany<{ id: string; email: string; role: string; createdAt: Date; expiresAt: Date }>(
    {
      model: "invitation",
      where: [
        ...where,
        { field: "status", value: "pending" },
        { field: "expiresAt", operator: "gt", value: new Date() },
      ],
    },
  );
  return {
    members: (await Promise.all(people)).filter((one) => one !== null),
    invites: invites.map(({ id, email, role, createdAt, expiresAt }): Invite => ({
      id,
      email,
      role: roleOf(role),
      sent: iso(createdAt),
      expires: iso(expiresAt),
    })),
    seats: planOf((await billingPlan(company)) ?? "team").seats,
  };
}
async function billingPlan(company: string): Promise<PlanId | null> {
  const found = await (
    await auth.$context
  ).adapter.findOne<{ plan: PlanId | null }>({
    model: "organization",
    where: [{ field: "id", value: company }],
  });
  return found?.plan ?? null;
}
/** Does something to the team, then says how it stands. */
async function changeTeam(visit: Visit, act: (session: InCompany) => Promise<Answer>): Promise<Result<Team>> {
  const session = await inCompany(visit, true);
  if (isFail(session)) return session;
  const { code } = await act(session);
  return code ? failure(code) : ok(await teamOf(session.company.id));
}
/** The membership of someone in this company. Never one from another. */
async function memberId(company: string, userId: string): Promise<string> {
  const found = await (
    await auth.$context
  ).adapter.findOne<{ id: string }>({
    model: "member",
    where: [
      { field: "organizationId", value: company },
      { field: "userId", value: userId },
    ],
  });
  return found?.id ?? "";
}

/** "Chrome on Windows", from what a browser calls itself. */
function deviceName(agent: string): string {
  const pick = (names: [RegExp, string][], other: string) => names.find(([is]) => is.test(agent))?.[1] ?? other;
  const browser = pick(
    [
      [/Edg\//, "Edge"],
      [/OPR\//, "Opera"],
      [/Firefox|FxiOS/, "Firefox"],
      [/Chrome|CriOS/, "Chrome"],
      [/Safari/, "Safari"],
    ],
    "A browser",
  );
  const system = pick(
    [
      [/iPhone/, "iPhone"],
      [/iPad/, "iPad"],
      [/Android/, "Android"],
      [/Windows/, "Windows"],
      [/Mac OS X/, "Mac"],
      [/Linux/, "Linux"],
    ],
    "",
  );
  return system ? `${browser} on ${system}` : browser;
}
async function sessionsOf(visit: Visit): Promise<{ id: string; token: string; device: Device }[] | null> {
  const mine = await visit.session();
  if (!mine) return null;
  const found = await (await auth.$context).internalAdapter.listSessions(mine.user.id);
  return found
    .filter(({ expiresAt }) => new Date(expiresAt) > new Date())
    .map(({ id, token, userAgent, ipAddress, updatedAt }) => ({
      id,
      token,
      device: {
        id,
        name: deviceName(userAgent ?? ""),
        place: ipAddress ? ipAddress : "Somewhere we can't tell",
        seen: iso(updatedAt),
        isThis: id === mine.sessionId,
      },
    }));
}

/** The calls, each given what the browser sent, which could be anything. */
type Calls = {
  [Name in Exclude<keyof AccountApi, "continueWith" | "addPasskey">]: (
    visit: Visit,
    ask: Record<string, unknown>,
  ) => ReturnType<AccountApi[Name]>;
};
const calls: Calls = {
  async getSession(visit) {
    const session = await visit.session();
    return session && plain(session);
  },
  async sendCode(visit, ask) {
    const email = text(ask.email, 200).toLowerCase();
    if (!isEmail(email)) return { ok: false, errors: { email: "That doesn't look like an email address" } };
    const { code } = await visit.go("/email-otp/send-verification-otp", { email, type: "sign-in" });
    return code ? failure(code) : ok({ again: 30 });
  },
  async checkCode(visit, ask) {
    const email = text(ask.email, 200).toLowerCase();
    const { code } = await visit.go("/sign-in/email-otp", { email, otp: text(ask.code, 12) });
    if (!code) return current(visit);
    if (code === "OTP_EXPIRED") {
      return { ok: false, reason: "expired", errors: { code: "That code has run out. Send yourself a new one." } };
    }
    if (code === "TOO_MANY_ATTEMPTS") {
      return { ok: false, reason: "too-many", errors: { code: "That's too many tries. Send yourself a new code." } };
    }
    if (code === "INVALID_OTP") {
      return { ok: false, errors: { code: "That isn't the code we sent. Check the newest email." } };
    }
    return failure(code);
  },
  async signOut(visit) {
    const { code } = await visit.go("/sign-out", {});
    return code ? failure(code) : ok(undefined);
  },

  async saveProfile(visit, ask) {
    const name = text(ask.name, 100);
    if (!name) return { ok: false, errors: { name: "Please tell us your name" } };
    const { code } = await visit.go("/update-user", { name });
    return code ? failure(code) : current(visit);
  },
  async createCompany(visit, ask) {
    const name = text(ask.name, 100);
    if (!name) return { ok: false, errors: { company: "Please give it a name" } };
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto.randomUUID().slice(0, 8)}`;
    const { code } = await visit.go("/organization/create", {
      name,
      slug,
      size: text(ask.size, 50),
      use: text(ask.use, 100),
    });
    return code ? failure(code) : current(visit);
  },
  async deleteAccount(visit, ask) {
    const session = await visit.session();
    if (!session) return signedOut;
    if (text(ask.email, 200).toLowerCase() !== session.user.email) {
      return { ok: false, errors: { email: "That isn't the address of this account" } };
    }
    // After a day, Better Auth wants them to sign in again first.
    const { code } = await visit.go("/delete-user", {});
    return code ? failure(code) : ok(undefined);
  },
  async listDevices(visit) {
    const sessions = await sessionsOf(visit);
    return sessions ? ok(sessions.map(({ device }) => device)) : signedOut;
  },
  async signOutDevice(visit, ask) {
    const sessions = await sessionsOf(visit);
    if (!sessions) return signedOut;
    // The browser knows a device by its id. Its token would let anyone who saw it sign in.
    const token = sessions.find(({ id }) => id === ask.id)?.token;
    if (ask.id === "others") await visit.go("/revoke-other-sessions", {});
    else if (token) await visit.go("/revoke-session", { token });
    return calls.listDevices(visit, {});
  },

  async getTeam(visit) {
    const session = await inCompany(visit);
    return isFail(session) ? session : ok(await teamOf(session.company.id));
  },
  async invite(visit, ask) {
    const session = await inCompany(visit, true);
    if (isFail(session)) return session;
    const emails = Array.isArray(ask.emails)
      ? ask.emails.slice(0, 50).map((email) => text(email, 200).toLowerCase())
      : [];
    const errors: Record<string, string> = {};
    const said: Record<string, string> = {
      USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: "is already in the team",
      USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: "already has an invite",
      NO_ROOM: "is one more than your plan has room for",
    };
    for (const email of new Set(emails.filter(Boolean))) {
      if (!isEmail(email)) {
        errors[email] = "isn't an email address";
        continue;
      }
      const { code } = await visit.go("/organization/invite-member", {
        email,
        role: roleOf(text(ask.role, 20)),
        organizationId: session.company.id,
      });
      if (!code) continue;
      if (!(code in said)) return failure(code);
      errors[email] = said[code];
    }
    return Object.keys(errors).length > 0 ? { ok: false, errors } : ok(await teamOf(session.company.id));
  },
  resendInvite: (visit, ask) =>
    changeTeam(visit, async ({ company }) => {
      const found = (await teamOf(company.id)).invites.find(({ id }) => id === ask.id);
      if (!found) return { data: null, code: "NOT_FOUND" };
      const { email, role } = found;
      return visit.go("/organization/invite-member", { email, role, organizationId: company.id, resend: true });
    }),
  cancelInvite: (visit, ask) =>
    changeTeam(visit, () => visit.go("/organization/cancel-invitation", { invitationId: text(ask.id, 100) })),
  changeRole: (visit, ask) =>
    changeTeam(visit, async ({ company }) =>
      visit.go("/organization/update-member-role", {
        memberId: await memberId(company.id, text(ask.id, 100)),
        role: roleOf(text(ask.role, 20)),
        organizationId: company.id,
      }),
    ),
  removeMember: (visit, ask) =>
    changeTeam(visit, async ({ company }) =>
      visit.go("/organization/remove-member", {
        memberIdOrEmail: await memberId(company.id, text(ask.id, 100)),
        organizationId: company.id,
      }),
    ),
  async getInvitation(_, ask): Promise<Invitation | null> {
    const { adapter } = await auth.$context;
    const one = <T>(model: string, id: string) => adapter.findOne<T>({ model, where: [{ field: "id", value: id }] });
    const found = await one<{
      email: string;
      role: string;
      status: string;
      expiresAt: Date;
      organizationId: string;
      inviterId: string;
    }>("invitation", text(ask.token, 100));
    if (!found || found.status === "canceled") return null;
    const [company, by] = await Promise.all([
      one<{ name: string }>("organization", found.organizationId),
      one<{ name: string; email: string }>("user", found.inviterId),
    ]);
    if (!company) return null;
    return {
      company: company.name,
      by: by?.name || by?.email || company.name,
      role: roleOf(found.role),
      email: found.email,
      state: found.status !== "pending" ? "used" : new Date(found.expiresAt) < new Date() ? "expired" : "open",
    };
  },
  async acceptInvitation(visit, ask) {
    const { code } = await visit.go("/organization/accept-invitation", { invitationId: text(ask.token, 100) });
    return code ? failure(code) : current(visit);
  },

  async getBilling(visit) {
    const session = await inCompany(visit);
    return isFail(session) ? session : ok(await billingOf(session.company.id));
  },
  async changePlan(visit, ask) {
    const session = await inCompany(visit, true);
    if (isFail(session)) return session;
    const { plan, every } = ask;
    if (!isPlan(plan) || !isEvery(every)) return fail("There is no such plan.");
    const { members, invites } = await teamOf(session.company.id);
    return changePlan(session.company.id, session.user.email, members.length + invites.length, { plan, every });
  },
  async changeCard(visit) {
    const session = await inCompany(visit, true);
    return isFail(session) ? session : changeCard(session.company.id);
  },
  async cancelPlan(visit, ask) {
    const session = await inCompany(visit, true);
    return isFail(session) ? session : setEnding(session.company.id, true, text(ask.why, 500));
  },
  async resumePlan(visit) {
    const session = await inCompany(visit, true);
    return isFail(session) ? session : setEnding(session.company.id, false);
  },
};

/** Takes `{ call, ask }` and answers with what the call gives. */
export async function answerAccount(request: Request): Promise<Response> {
  // Only your own pages may ask.
  const { baseURL } = await auth.$context;
  if (request.headers.get("origin") !== new URL(baseURL).origin) return new Response(null, { status: 403 });
  const sent = (await request.json().catch(() => null)) as { call?: unknown; ask?: unknown } | null;
  if (typeof sent?.call !== "string" || !Object.hasOwn(calls, sent.call)) return new Response(null, { status: 404 });

  const visit = new Visit(request);
  const ask = typeof sent.ask === "object" && sent.ask !== null ? (sent.ask as Record<string, unknown>) : {};
  try {
    const headers = new Headers({ "cache-control": "no-store" });
    const answer = await calls[sent.call as keyof Calls](visit, ask);
    for (const cookie of visit.cookies) headers.append("set-cookie", cookie);
    return Response.json(answer, { headers });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 500 });
  }
}
