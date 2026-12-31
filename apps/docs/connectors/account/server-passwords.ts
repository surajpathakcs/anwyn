// The calls about passwords and a change of address. The rules themselves are in `passwords.ts`.
import { APIError } from "better-auth/api";
import { ways } from "@/account/base";
import { passwordProblem } from "@/account/password";
import { auth } from "./auth";
import { closeOldWays, isFresh, refuseWeak, tell, tellNoPassword } from "./passwords";
import {
  current,
  failure,
  fail,
  field,
  isEmail,
  ok,
  signedOut,
  stale,
  text,
  wrongCode,
  type Calls,
  type Fail,
} from "./visit";

type Ask = Record<string, unknown>;
type Mine =
  "checkPassword" | "sendReset" | "openReset" | "resetPassword" | "savePassword" | "sendEmailChange" | "changeEmail";

const off = fail("Passwords aren't used here. Sign in with a code.", "not-allowed");
const spent: Fail = { ok: false, reason: "expired" };
const notAnEmail = field("email", "That doesn't look like an email address");
const emailIn = (ask: Ask): string => text(ask.email, 200).toLowerCase();
/** Exactly as it was typed, spaces and all. */
const secret = (value: unknown): string => (typeof value === "string" ? value : "");

/** Whose link this is, while it works. Better Auth forgets it once it's used or has run out. */
async function ownerOf(token: string): Promise<{ id: string; email: string } | null> {
  const { internalAdapter } = await auth.$context;
  const link = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  if (!link || new Date(link.expiresAt) < new Date()) return null;
  return internalAdapter.findUserById(link.value);
}

export const passwordCalls: Pick<Calls, Mine> = {
  async checkPassword(visit, ask) {
    if (!ways.password) return off;
    const email = emailIn(ask);
    const password = secret(ask.password);
    const { code } = await visit.signIn(() => visit.go("/sign-in/email", { email, password }));
    if (!code) return current(visit);
    // The same words for each of these, or they'd say who has an account.
    const isWrong = ["INVALID_EMAIL_OR_PASSWORD", "INVALID_EMAIL", "PASSWORD_TOO_LONG"].includes(code);
    return isWrong ? field("password", "That address and password don't go together") : failure(code);
  },
  async sendReset(visit, ask) {
    if (!ways.password) return off;
    const email = emailIn(ask);
    if (!isEmail(email)) return notAnEmail;
    const { code } = await visit.go("/request-password-reset", { email });
    if (code === "TOO_MANY_TRIES") return fail("That's a lot of links. Use the newest, or wait an hour.", "too-many");
    if (code) return failure(code);
    if (!(await (await auth.$context).internalAdapter.findUserByEmail(email))) tellNoPassword(email);
    return ok({ again: 30 });
  },
  async openReset(_, ask) {
    if (!ways.password) return off;
    const owner = await ownerOf(text(ask.token, 100));
    return owner ? ok({ email: owner.email }) : spent;
  },
  async resetPassword(visit, ask) {
    if (!ways.password) return off;
    const token = text(ask.token, 100);
    const password = secret(ask.password);
    const owner = await ownerOf(token);
    if (!owner) return spent;
    const problem = passwordProblem(password, owner.email);
    if (problem) return field("password", problem);
    const { code } = await visit.go("/reset-password", { token, newPassword: password });
    if (code === "INVALID_TOKEN") return spent;
    if (code) return failure(code);
    const body = { email: owner.email, password };
    await visit.inside((headers) => auth.api.signInEmail({ body, headers, asResponse: true }));
    return current(visit);
  },
  async savePassword(visit, ask) {
    if (!ways.password) return off;
    const session = await visit.session();
    if (!session) return signedOut;
    const { user } = session;
    const password = secret(ask.password);
    const problem = passwordProblem(password, user.email);
    if (user.hasPassword) {
      const currentPassword = secret(ask.current);
      if (!currentPassword) return field("current", "Type the password you have now");
      if (problem) return field("password", problem);
      const { code } = await visit.go("/change-password", { currentPassword, newPassword: password });
      if (code === "INVALID_PASSWORD" || code === "PASSWORD_TOO_LONG") {
        return field("current", "That isn't your password");
      }
      if (code === "TOO_MANY_TRIES") {
        return fail("That's too many tries. Ask for a link by email instead.", "too-many");
      }
      return code ? failure(code) : current(visit);
    }
    // The first one: whoever finds this page open mustn't be able to add a way in for themselves.
    if (!isFresh(session.since)) return stale;
    if (problem) return field("password", problem);
    try {
      await refuseWeak(password, user.email);
      await visit.inside((headers) =>
        auth.api.setPassword({ body: { newPassword: password }, headers, asResponse: true }),
      );
    } catch (error) {
      if (error instanceof APIError && error.body?.code) return failure(error.body.code);
      throw error;
    }
    await closeOldWays((await auth.$context).adapter, user);
    tell(user.email, "your account has a password now");
    return current(visit);
  },

  async sendEmailChange(visit, ask) {
    const session = await visit.session();
    if (!session) return signedOut;
    const email = emailIn(ask);
    if (!isEmail(email)) return notAnEmail;
    if (email === session.user.email) return field("email", "That's the address you have now");
    const { code } = await visit.go("/email-otp/request-email-change", { newEmail: email });
    if (code === "TOO_MANY_TRIES") return fail("That's a lot of codes. Wait an hour, then try again.", "too-many");
    if (code) return failure(code);
    // The page can't say that it's taken, or anyone could ask who has an account. Whoever has it is told instead.
    if (await (await auth.$context).internalAdapter.findUserByEmail(email)) {
      tell(
        email,
        "this address has an account already",
        "Someone tried to move another account to this address. It can only have one, so nothing has changed.\n\nIf it was you, delete the account that's here first. If it wasn't, you can ignore this.",
      );
    }
    return ok({ again: 30 });
  },
  async changeEmail(visit, ask) {
    const { code } = await visit.go("/email-otp/change-email", { newEmail: emailIn(ask), otp: text(ask.code, 12) });
    if (code === "TOO_MANY_TRIES")
      return fail("That's a lot of wrong codes. Wait an hour, then try again.", "too-many");
    return code ? (wrongCode(code) ?? failure(code)) : current(visit);
  },
};
