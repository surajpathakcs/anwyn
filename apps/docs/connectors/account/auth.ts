// Who people are, on your server. The database is a local file: change that one line for your own.
import { DatabaseSync } from "node:sqlite";
import { passkey } from "@better-auth/passkey";
import { betterAuth, getCurrentAdapter } from "better-auth";
import { APIError } from "better-auth/api";
import { emailOTP, organization } from "better-auth/plugins";
import { base, product, ways } from "@/account/base";
import { stopNow } from "./billing";
import { companyOf, leaveCompanies, seatsOf, takenIn } from "./company";
import { sendEmail, sendLater, site } from "./email";
import { after, before, tidyAfter } from "./guards";
import { emailAndPassword, freshAge } from "./passwords";
import { closeSmallPages } from "./stripe";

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
    ways.google && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? {
          // Not for an address Google hasn't checked, or someone could sign up with yours.
          google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, requireEmailVerification: true },
        }
      : {},
  emailAndPassword,
  hooks: { before, after },
  session: { freshAge },
  // A link to choose a password is kept scrambled, so a stolen copy of the database opens nothing.
  verification: { storeIdentifier: { default: "plain", overrides: { "reset-password:": "hashed" } } },
  // Better Auth's other ways to do what these pages do. Nothing here uses them, so they're shut.
  disabledPaths: [
    "/sign-up/email",
    // It says whether a password is right, to anyone at an open page, as often as they ask.
    "/verify-password",
    "/delete-user/callback",
    "/link-social",
    "/unlink-account",
    "/passkey/update-passkey",
    "/forget-password/email-otp",
    "/email-otp/request-password-reset",
    "/email-otp/reset-password",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
  ],
  user: {
    deleteUser: {
      enabled: true,
      beforeDelete: async ({ id }): Promise<void> => leaveCompanies((await auth.$context).adapter, id, stopNow),
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Back to the company they belong to.
        before: async (session): Promise<{ data: Record<string, unknown> }> => {
          // Through the transaction this may be part of. Going around it would wait for ever.
          const adapter = await getCurrentAdapter((await auth.$context).adapter);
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
      changeEmail: { enabled: true },
      sendVerificationOTP: async ({ email, otp, type }) => {
        const text = `${otp}\n\nIt works for ten minutes. If you didn't ask for it, you can ignore this.`;
        if (type === "sign-in") {
          await sendEmail({ to: email, subject: `Your code for ${product.name}: ${otp}`, text });
        } else if (type === "change-email") {
          sendLater({ to: email, subject: `Your code to use this address for ${product.name}: ${otp}`, text });
        }
      },
    }),
    organization({
      // Only by deleting the account, which stops the payments first.
      disableOrganizationDeletion: true,
      invitationExpiresIn: 7 * 24 * 60 * 60,
      requireEmailVerificationOnInvitation: true,
      membershipLimit: async (_, { id }): Promise<number> =>
        seatsOf(await companyOf((await auth.$context).adapter, id)),
      schema: {
        organization: {
          additionalFields: {
            plan: own,
            every: own,
            billing: own,
            ending: { ...own, type: "boolean" },
            until: own,
            customer: own,
            subscription: own,
            size: { type: "string", required: false },
            use: { type: "string", required: false },
          },
        },
      },
      organizationHooks: {
        beforeCreateInvitation: async ({ organization }): Promise<void> => {
          const { adapter } = await auth.$context;
          const seats = seatsOf(await companyOf(adapter, organization.id));
          if (seats === 0) throw new APIError("FORBIDDEN", { code: "NOT_PAID", message: "The plan isn't paid for" });
          const taken = await takenIn(adapter, organization.id);
          if (taken >= seats) {
            throw new APIError("FORBIDDEN", { code: "NO_ROOM", message: "The plan has no room for more people" });
          }
          // A payment page that's open was checked for fewer people than this.
          await closeSmallPages(organization.id, taken + 1);
        },
      },
      sendInvitationEmail: ({ id, email, organization, inviter }) =>
        sendEmail({
          to: email,
          subject: `${inviter.user.name || inviter.user.email} invited you to ${organization.name}`,
          text: `Join them here, within a week:\n${site}${base}/join?invite=${id}`,
        }),
    }),
    ...(ways.passkey ? [passkey({ rpName: product.name })] : []),
  ],
});

// Every request to Better Auth comes through here, from its own route and from `visit.ts`.
auth.handler = tidyAfter(auth.handler);
