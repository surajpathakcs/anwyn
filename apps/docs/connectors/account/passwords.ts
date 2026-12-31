// What a password has to be, and the emails about it. When each rule is asked is in `guards.ts`.
import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { isPasswordCompromised } from "better-auth/plugins";
import { base, product, ways } from "@/account/base";
import { longest, passwordProblem, shortest } from "@/account/password";
import { sendLater, site } from "./email";
import { clearTries, type Adapter } from "./limits";

/** How recent a sign-in must be to change how an account is opened, in seconds. */
export const freshAge = 15 * 60;
/** How long a link to choose a new password works, in seconds. */
const linkAge = 30 * 60;

/** What wrong passwords are counted under. */
export const guesses = (email: string): string => `password:${email.trim().toLowerCase()}`;
export const wasIt = "If this wasn't you, sign out your other devices and write to us straight away.";

/** News for the person whose account it is. */
export function tell(to: string, subject: string, text = wasIt): void {
  sendLater({ to, subject: `${product.name}: ${subject}`, text });
}
/** For an address that asked for a link and can't have one. The page says the same to everyone. */
export function tellNoPassword(to: string): void {
  tell(
    to,
    "there's no password to change",
    `Someone asked for a new password for this address, but it can't be opened with one.\n\nSign in or make an account with a code: ${site}${base}\n\nIf it wasn't you, you can ignore this.`,
  );
}

/** After a password or an address has changed: links sent before then stop working, and guesses are forgotten. */
export async function closeOldWays(adapter: Adapter, user: { id: string; email: string }): Promise<void> {
  // A link's row holds whose it is. No other kind of row does.
  await adapter.deleteMany({ model: "verification", where: [{ field: "value", value: user.id }] });
  await clearTries(adapter, guesses(user.email));
}

export const emailAndPassword: BetterAuthOptions["emailAndPassword"] = ways.password
  ? {
      enabled: true,
      // Accounts are made by a code or Google, which prove the address. A password is chosen after that, so nobody can
      // wait with one in an account made in someone else's name.
      disableSignUp: true,
      requireEmailVerification: true,
      minPasswordLength: shortest,
      // It counts an emoji as two or more. `passwordProblem` counts what people see.
      maxPasswordLength: longest * 2,
      resetPasswordTokenExpiresIn: linkAge,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        // A code comes first here: it proves the address, and throws out whatever was there before.
        if (!user.emailVerified) return tellNoPassword(user.email);
        sendLater({
          to: user.email,
          subject: `Choose a new password for ${product.name}`,
          text: `Open this within half an hour. It works once:\n${site}${base}/reset?token=${token}\n\nIf you didn't ask for it, you can ignore this. Your password stays as it is.`,
        });
      },
      onPasswordReset: async ({ user }) => {
        // Loaded late: `auth.ts` needs this file first.
        const { auth } = await import("./auth");
        await closeOldWays((await auth.$context).adapter, user);
        tell(user.email, "your password was changed", `Every device was signed out.\n\n${wasIt}`);
      },
    }
  : { enabled: false };

/** Whether a password is in a list of leaked ones. Only five letters of its scrambled form leave your server. */
async function isLeaked(password: string): Promise<boolean> {
  const tooSlow = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000));
  // When the list can't be reached, people can still change their password.
  return Promise.race([isPasswordCompromised(password).catch(() => false), tooSlow]);
}
/** Refuses a password that's too short, too common or known to have leaked. */
export async function refuseWeak(password: string, email?: string): Promise<void> {
  if (passwordProblem(password, email)) throw new APIError("BAD_REQUEST", { code: "WEAK_PASSWORD" });
  if (await isLeaked(password)) throw new APIError("BAD_REQUEST", { code: "LEAKED_PASSWORD" });
}

export const isFresh = (signedIn: Date): boolean => Date.now() - new Date(signedIn).getTime() < freshAge * 1000;
