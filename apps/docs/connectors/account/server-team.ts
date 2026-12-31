// The calls about the people in a company.
import { planOf } from "@/account/plans";
import type { Company, Invitation, Invite, Member, Result, Session, Team } from "@/account/types";
import { auth } from "./auth";
import { companyOf, roleOf } from "./company";
import {
  current,
  failure,
  fail,
  iso,
  isEmail,
  notAllowed,
  ok,
  signedOut,
  text,
  type Answer,
  type Calls,
  type Fail,
  type Visit,
} from "./visit";

export type InCompany = Session & { company: Company };
/** Whoever asks, if they're in a company: anyone there, those who lead it, or an owner. */
export async function inCompany(visit: Visit, who: "anyone" | "lead" | "owner" = "anyone"): Promise<InCompany | Fail> {
  const session = await visit.session();
  if (!session) return signedOut;
  if (!session.company) return fail("Make a company first.");
  if (who === "lead" && session.role === "member") return notAllowed;
  if (who === "owner" && session.role !== "owner") {
    return fail("Only an owner can change the plan or the card.", "not-allowed");
  }
  return { ...session, company: session.company };
}
export const isFail = (value: InCompany | Fail): value is Fail => "ok" in value;

export async function teamOf(company: string): Promise<Team> {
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
    seats: planOf((await companyOf(adapter, company))?.plan ?? "team").seats,
  };
}
/** Does something to the team, then says how it stands. */
async function changeTeam(visit: Visit, act: (session: InCompany) => Promise<Answer>): Promise<Result<Team>> {
  const session = await inCompany(visit, "lead");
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

type Mine =
  | "getTeam"
  | "invite"
  | "resendInvite"
  | "cancelInvite"
  | "changeRole"
  | "removeMember"
  | "getInvitation"
  | "acceptInvitation";

export const teamCalls: Pick<Calls, Mine> = {
  async getTeam(visit) {
    const session = await inCompany(visit);
    return isFail(session) ? session : ok(await teamOf(session.company.id));
  },
  async invite(visit, ask) {
    const session = await inCompany(visit, "lead");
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
    let sent = 0;
    /** What stopped it. Those after it aren't tried. */
    let stopped = "";
    for (const email of new Set(emails.filter(Boolean))) {
      if (stopped) {
        errors[email] = stopped;
        continue;
      }
      if (!isEmail(email)) {
        errors[email] = "isn't an email address";
        continue;
      }
      const { code } = await visit.go("/organization/invite-member", {
        email,
        role: roleOf(text(ask.role, 20)),
        organizationId: session.company.id,
      });
      if (!code) {
        sent += 1;
        continue;
      }
      if (code === "TOO_MANY_TRIES") errors[email] = "has had a lot of invites. Wait an hour";
      else if (code in said) errors[email] = said[code];
      else {
        const why = failure(code);
        // Nobody has been written to yet, so there's one answer for all.
        if (sent === 0) return why;
        const then = why.message?.replace("That didn't work. ", "") ?? "Sign in and try again.";
        stopped = `wasn't sent. ${then}`.replace(/\.$/, "");
        errors[email] = stopped;
      }
    }
    return Object.keys(errors).length > 0 ? { ok: false, errors } : ok(await teamOf(session.company.id));
  },
  resendInvite: (visit, ask) =>
    changeTeam(visit, async ({ company }) => {
      const found = (await teamOf(company.id)).invites.find(({ id }) => id === ask.id);
      if (!found) return { data: null, code: "NOT_FOUND" };
      const { email, role } = found;
      const answer = await visit.go("/organization/invite-member", {
        email,
        role,
        organizationId: company.id,
        resend: true,
      });
      return answer.code === "TOO_MANY_TRIES" ? { ...answer, code: "TOO_MANY_INVITES" } : answer;
    }),
  cancelInvite: (visit, ask) =>
    changeTeam(visit, () => visit.go("/organization/cancel-invitation", { invitationId: text(ask.id, 100) })),
  changeRole: (visit, ask) =>
    changeTeam(visit, async ({ company, role: own }) => {
      const role = roleOf(text(ask.role, 20));
      if (role === "owner" && own !== "owner") return { data: null, code: "OWNERS_ONLY" };
      return visit.go("/organization/update-member-role", {
        memberId: await memberId(company.id, text(ask.id, 100)),
        role,
        organizationId: company.id,
      });
    }),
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
};
