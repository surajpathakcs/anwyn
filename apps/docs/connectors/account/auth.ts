// Who people are, on your server. The database is a local file: change that one line for your own.
import { DatabaseSync } from "node:sqlite";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { emailOTP, organization } from "better-auth/plugins";
import { base, product } from "@/account/base";
import { planOf } from "@/account/plans";
import type { PlanId } from "@/account/types";
import { stopNow } from "./billing";
import { sendEmail } from "./email";

const site = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

/** Kept by the server alone: `input: false` means no request can set these. */
const own = { type: "string", required: false, input: false } as const;

export const auth = betterAuth({
  appName: product.name,
  baseURL: site,
  database: new DatabaseSync(process.env.ACCOUNT_DB ?? "account.db"),
  // In the database, so the limits hold when your server runs in several places.
  rateLimit: { storage: "database" },
  socialProviders:
    GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } }
      : {},
  user: { deleteUser: { enabled: true, beforeDelete: ({ id }) => leaveCompanies(id) } },
  databaseHooks: {
    session: {
      create: {
        // Back to the company they belong to.
        before: async (session) => {
          const { adapter } = await auth.$context;
          const member = await adapter.findOne<{ organizationId: string }>({
            model: "member",
            where: [{ field: "userId", value: session.userId }],
          });
          return { data: { ...session, activeOrganizationId: member?.organizationId ?? null } };
        },
      },
    },
  },
  plugins: [
    emailOTP({
      expiresIn: 600,
      allowedAttempts: 5,
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type !== "sign-in") return;
        await sendEmail({
          to: email,
          subject: `Your code for ${product.name}: ${otp}`,
          text: `${otp}\n\nIt works for ten minutes. If you didn't ask for it, you can ignore this.`,
        });
      },
    }),
    organization({
      // Only by deleting the account, which stops the payments first.
      disableOrganizationDeletion: true,
      invitationExpiresIn: 7 * 24 * 60 * 60,
      membershipLimit: (_, { id }) => seatsOf(id),
      schema: {
        organization: {
          additionalFields: {
            plan: own,
            every: own,
            billing: own,
            until: own,
            customer: own,
            subscription: own,
            size: { type: "string", required: false },
            use: { type: "string", required: false },
          },
        },
      },
      organizationHooks: {
        beforeCreateInvitation: async ({ organization }) => {
          const { adapter } = await auth.$context;
          const where = [{ field: "organizationId", value: organization.id }];
          const members = await adapter.count({ model: "member", where });
          const invites = await adapter.count({
            model: "invitation",
            where: [
              ...where,
              { field: "status", value: "pending" },
              { field: "expiresAt", operator: "gt", value: new Date() },
            ],
          });
          if (members + invites >= (await seatsOf(organization.id))) {
            throw new APIError("FORBIDDEN", { code: "NO_ROOM", message: "The plan has no room for more people" });
          }
        },
      },
      sendInvitationEmail: ({ id, email, organization, inviter }) =>
        sendEmail({
          to: email,
          subject: `${inviter.user.name || inviter.user.email} invited you to ${organization.name}`,
          text: `Join them here, within a week:\n${site}${base}/join?invite=${id}`,
        }),
    }),
    passkey({ rpName: product.name }),
  ],
});

async function seatsOf(company: string): Promise<number> {
  const { adapter } = await auth.$context;
  const found = await adapter.findOne<{ plan: PlanId | null }>({
    model: "organization",
    where: [{ field: "id", value: company }],
  });
  return planOf(found?.plan ?? "team").seats;
}

/** Before an account goes: ends what they alone own, and refuses if that would leave others without an owner. */
async function leaveCompanies(userId: string): Promise<void> {
  const { adapter } = await auth.$context;
  const mine = await adapter.findMany<{ organizationId: string; role: string }>({
    model: "member",
    where: [{ field: "userId", value: userId }],
  });
  const ending: string[] = [];
  for (const { organizationId, role } of mine) {
    if (role !== "owner") continue;
    const all = await adapter.findMany<{ role: string }>({
      model: "member",
      where: [{ field: "organizationId", value: organizationId }],
    });
    if (all.length === 1) ending.push(organizationId);
    else if (all.filter((member) => member.role === "owner").length === 1) {
      throw new APIError("BAD_REQUEST", { code: "NEEDS_OWNER", message: "Others are still in the company" });
    }
  }
  for (const id of ending) {
    await stopNow(id);
    const where = [{ field: "organizationId", value: id }];
    await adapter.deleteMany({ model: "invitation", where });
    await adapter.deleteMany({ model: "member", where });
    await adapter.delete({ model: "organization", where: [{ field: "id", value: id }] });
  }
  await adapter.deleteMany({ model: "member", where: [{ field: "userId", value: userId }] });
}
