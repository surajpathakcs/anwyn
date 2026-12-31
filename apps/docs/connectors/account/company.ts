// What your server knows about a company: its plan, its people, and how many more it has room for.
import type { AuthContext } from "better-auth";
import { APIError } from "better-auth/api";
import { planOf, trialDays } from "@/account/plans";
import type { Billing, BillingStatus, Every, PlanId, Role } from "@/account/types";

type Database = Pick<AuthContext["adapter"], "count" | "delete" | "deleteMany" | "findMany" | "findOne">;

export interface CompanyRow {
  id: string;
  name: string;
  createdAt: Date;
  plan: PlanId | null;
  every: Every | null;
  /** What's paid. Whether it stops at the end of that is `ending`. */
  billing: Exclude<BillingStatus, "ending"> | null;
  ending: boolean | null;
  until: string | null;
  customer: string | null;
  subscription: string | null;
}
const DAY = 86_400_000;
export const isoDay = (time: number): string => new Date(time).toISOString().slice(0, 10);

export const companyOf = (adapter: Database, id: string): Promise<CompanyRow | null> =>
  adapter.findOne<CompanyRow>({ model: "organization", where: [{ field: "id", value: id }] });

/**
 * The one role someone has here. Better Auth can keep several, as "member,admin". `guards.ts` refuses that at the door,
 * and this takes the highest should one be there already.
 */
export function roleOf(kept: string): Role {
  const roles = kept.split(",").map((role) => role.trim());
  return roles.includes("owner") ? "owner" : roles.includes("admin") ? "admin" : "member";
}
export const isRole = (role: unknown): role is Role => role === "owner" || role === "admin" || role === "member";

/** How the plan stands today. A trial ends by itself, so nothing has to write that down. */
export function standingOf(company: CompanyRow): Pick<Billing, "status" | "until" | "isEnding"> {
  const until = company.until ?? isoDay(new Date(company.createdAt).getTime() + trialDays * DAY);
  const known = company.billing ?? "trial";
  if (known === "trial" && until < isoDay(Date.now())) return { status: "ended", until, isEnding: false };
  const isEnding = Boolean(company.ending) && (known === "active" || known === "past-due");
  return { status: isEnding && known === "active" ? "ending" : known, until, isEnding };
}
/** How many people may be here before someone new is let in. None when it isn't paid for: whoever is here stays. */
export function seatsOf(company: CompanyRow | null): number {
  if (!company) return 0;
  const { status } = standingOf(company);
  return status === "ended" || status === "past-due" ? 0 : planOf(company.plan ?? "team").seats;
}
/** The people here, and the invites that are still open. */
export async function takenIn(adapter: Database, id: string): Promise<number> {
  const where = [{ field: "organizationId", value: id }];
  const members = await adapter.count({ model: "member", where });
  const invites = await adapter.count({
    model: "invitation",
    where: [...where, { field: "status", value: "pending" }, { field: "expiresAt", operator: "gt", value: new Date() }],
  });
  return members + invites;
}

/**
 * Before an account goes: ends what they alone own, and refuses if that would leave others without an owner. `stop` ends
 * the payments.
 */
export async function leaveCompanies(
  adapter: Database,
  userId: string,
  stop: (company: string) => Promise<void>,
): Promise<void> {
  const mine = await adapter.findMany<{ organizationId: string; role: string }>({
    model: "member",
    where: [{ field: "userId", value: userId }],
  });
  const ending: string[] = [];
  for (const { organizationId, role } of mine) {
    if (roleOf(role) !== "owner") continue;
    const all = await adapter.findMany<{ role: string }>({
      model: "member",
      where: [{ field: "organizationId", value: organizationId }],
    });
    if (all.length === 1) ending.push(organizationId);
    else if (all.filter((member) => roleOf(member.role) === "owner").length === 1) {
      throw new APIError("BAD_REQUEST", { code: "NEEDS_OWNER", message: "Others are still in the company" });
    }
  }
  for (const id of ending) {
    await stop(id);
    const where = [{ field: "organizationId", value: id }];
    await adapter.deleteMany({ model: "invitation", where });
    await adapter.deleteMany({ model: "member", where });
    await adapter.delete({ model: "organization", where: [{ field: "id", value: id }] });
  }
  await adapter.deleteMany({ model: "member", where: [{ field: "userId", value: userId }] });
}
