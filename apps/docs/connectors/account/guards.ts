// The rules around Better Auth's own calls. They're kept inside it, so they hold for every request, whether it comes through
// your pages or not.
import { AsyncLocalStorage } from "node:async_hooks";
import type { GenericEndpointContext } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx, isAPIError } from "better-auth/api";
import { knownBrowser, rememberBrowser } from "./browser";
import { isRole } from "./company";
import { giveBack, takeTry, takeTurn } from "./limits";
import { closeOldWays, guesses, isFresh, refuseWeak, tell, wasIt } from "./passwords";

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");
const emailOf = (value: unknown): string => textOf(value).trim().toLowerCase().slice(0, 320);
const bodyOf = (ctx: GenericEndpointContext) => (ctx.body ?? {}) as Record<string, unknown>;

/** The count a try belongs to: this browser's own if it has been here before, or the one all strangers share. */
async function countOf(ctx: GenericEndpointContext, kind: string, email: string): Promise<string> {
  const browser = await knownBrowser(ctx, email);
  return browser ? `${kind}:${browser}` : kind;
}
/** Wrong codes are counted by address, not by code, or asking for another would give five more guesses. */
async function takeGuess(ctx: GenericEndpointContext, email: string): Promise<void> {
  const key = await countOf(ctx, `code:${email}`, email);
  await takeTry(ctx.context.adapter, key, 10);
  await takeTry(ctx.context.adapter, `${key}:day`, 40, 24);
}
async function giveGuessBack(ctx: GenericEndpointContext, email: string): Promise<void> {
  const key = await countOf(ctx, `code:${email}`, email);
  await giveBack(ctx.context.adapter, key);
  await giveBack(ctx.context.adapter, `${key}:day`);
}
const takeSend = async (ctx: GenericEndpointContext, email: string): Promise<void> =>
  takeTry(ctx.context.adapter, await countOf(ctx, `sent:${email}`, email), 10);

async function needFresh(ctx: GenericEndpointContext): Promise<void> {
  const found = await getSessionFromCtx(ctx);
  if (found && !isFresh(found.session.createdAt)) throw new APIError("FORBIDDEN", { code: "SESSION_NOT_FRESH" });
}

/** The calls that count people or owners and then change them. Two at once could both be right alone and wrong together. */
const turns = new Set([
  "/delete-user",
  "/organization/accept-invitation",
  "/organization/invite-member",
  "/organization/leave",
  "/organization/remove-member",
  "/organization/update-member-role",
]);

interface Tidying {
  /** Always, such as giving a turn back. */
  done: (() => Promise<void>)[];
  /** Only when the request didn't work. */
  undo: (() => Promise<void>)[];
}
const tidying = new AsyncLocalStorage<Tidying>();
/**
 * Tidies up after a request, however it ends. `after` can't: Better Auth leaves it out when something breaks that isn't one
 * of its own errors, such as a call to Stripe.
 */
export function tidyAfter(handler: (request: Request) => Promise<Response>): (request: Request) => Promise<Response> {
  return async (request) => {
    const now: Tidying = { done: [], undo: [] };
    let worked = false;
    try {
      const response = await tidying.run(now, () => handler(request));
      worked = response.ok;
      return response;
    } finally {
      const acts = worked ? now.done : [...now.undo, ...now.done];
      // One that fails mustn't keep the others from running, or hide what went wrong.
      for (const act of acts) await act().catch(console.error);
    }
  };
}
async function companiesOf(ctx: GenericEndpointContext): Promise<string[]> {
  const { adapter } = ctx.context;
  const found = await getSessionFromCtx(ctx);
  if (!found) return [];
  const body = bodyOf(ctx);
  if (ctx.path === "/delete-user") {
    const where = [{ field: "userId", value: found.user.id }];
    const mine = await adapter.findMany<{ organizationId: string }>({ model: "member", where });
    return mine.map(({ organizationId }) => organizationId);
  }
  if (ctx.path === "/organization/accept-invitation") {
    const where = [{ field: "id", value: textOf(body.invitationId) }];
    const invite = await adapter.findOne<{ organizationId: string }>({ model: "invitation", where });
    return invite ? [invite.organizationId] : [];
  }
  const active = (found.session as { activeOrganizationId?: string | null }).activeOrganizationId;
  return [textOf(body.organizationId) || textOf(active)].filter(Boolean);
}
async function takeTurns(ctx: GenericEndpointContext, { done }: Tidying): Promise<void> {
  // Always in the same order, so two people with the same companies can't wait for each other.
  for (const id of [...new Set(await companiesOf(ctx))].sort()) done.push(await takeTurn(ctx.context.adapter, id));
}

/** Runs before each of Better Auth's own calls. */
export const before = createAuthMiddleware(async (ctx) => {
  const { adapter } = ctx.context;
  const body = bodyOf(ctx);
  const email = emailOf(body.email);
  switch (ctx.path) {
    case "/sign-in/email":
      // Your own server signs someone in after a reset, with a password it has just saved. That isn't a guess.
      if (ctx.request) await takeTry(adapter, await countOf(ctx, guesses(email), email), 10);
      return;
    case "/request-password-reset":
      await takeTry(adapter, await countOf(ctx, `reset:${email}`, email), 5);
      return;
    case "/email-otp/send-verification-otp":
      if (body.type !== "sign-in") throw new APIError("BAD_REQUEST", { code: "NOT_USED_HERE" });
      await takeSend(ctx, email);
      return;
    case "/sign-in/email-otp":
      await takeGuess(ctx, email);
      return;
    case "/reset-password":
      await refuseWeak(textOf(body.newPassword));
      return;
    case "/change-password": {
      const user = (await getSessionFromCtx(ctx))?.user;
      if (!user) return;
      await refuseWeak(textOf(body.newPassword), user.email);
      await takeTry(adapter, await countOf(ctx, guesses(user.email), user.email), 10);
      return { context: { body: { ...body, revokeOtherSessions: true } } };
    }
    case "/email-otp/request-email-change": {
      const user = (await getSessionFromCtx(ctx))?.user;
      if (!user) return;
      await needFresh(ctx);
      await takeTry(adapter, `move:${user.id}`, 10);
      await takeSend(ctx, emailOf(body.newEmail));
      return;
    }
    case "/email-otp/change-email":
      await takeGuess(ctx, emailOf(body.newEmail));
      return;
    case "/passkey/delete-passkey":
    case "/delete-user":
      await needFresh(ctx);
      break;
    case "/organization/invite-member": {
      const key = `invited:${email}`;
      await takeTry(adapter, key, 5);
      // One that's refused sends no email.
      tidying.getStore()?.undo.push(() => giveBack(adapter, key));
    }
  }
  if (ctx.path === "/organization/invite-member" || ctx.path === "/organization/update-member-role") {
    if (!isRole(body.role)) throw new APIError("BAD_REQUEST", { code: "ONE_ROLE", message: "One role each" });
  }
  const now = tidying.getStore();
  if (now && turns.has(ctx.path)) await takeTurns(ctx, now);
});

/** Runs after each of them, whether or not it worked. */
export const after = createAuthMiddleware(async (ctx) => {
  const { adapter, newSession, returned } = ctx.context;
  const signedIn = newSession?.user.email;
  // Before the browser gets its new name, so what's given back goes to the old one.
  if (signedIn && ctx.path === "/sign-in/email-otp") await giveGuessBack(ctx, signedIn);
  if (signedIn && ctx.path === "/sign-in/email" && ctx.request) {
    await giveBack(adapter, await countOf(ctx, guesses(signedIn), signedIn));
  }
  if (signedIn) await rememberBrowser(ctx, signedIn);

  // Google comes back as a redirect, which counts as an error here.
  if (isAPIError(returned)) return;
  if (ctx.path === "/request-password-reset" || ctx.path === "/email-otp/request-email-change") {
    // An address with an account takes a few thousandths of a second longer. This hides it.
    await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200));
    return;
  }
  // Who they were when they asked, with the old address.
  const user = ctx.context.session?.user;
  if (!user) return;
  switch (ctx.path) {
    case "/change-password":
      await closeOldWays(adapter, user);
      tell(user.email, "your password was changed", `Your other devices were signed out.\n\n${wasIt}`);
      return;
    case "/passkey/verify-registration":
      tell(user.email, "your account has a new passkey");
      return;
    case "/passkey/delete-passkey":
      tell(user.email, "a passkey was removed", `It can't sign in to your account any more.\n\n${wasIt}`);
      return;
    case "/email-otp/change-email":
      await closeOldWays(adapter, user);
      await rememberBrowser(ctx, emailOf(bodyOf(ctx).newEmail));
      tell(
        user.email,
        "your account has moved to another address",
        "You can't sign in with this one any more. If this wasn't you, write to us straight away.",
      );
  }
});
