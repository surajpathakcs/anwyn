// Answers the screens, on your server. One address takes every call, and each looks up for itself who is asking.
import { APIError } from "better-auth/api";
import { auth } from "./auth";
import { billingOf, changeCard, changePlan, setEnding } from "./billing";
import { deviceCalls } from "./server-devices";
import { passwordCalls } from "./server-passwords";
import { inCompany, isFail, teamCalls } from "./server-team";
import { isEvery, isPlan } from "./stripe";
import {
  current,
  failure,
  fail,
  field,
  isEmail,
  ok,
  plain,
  signedOut,
  text,
  Visit,
  wrongCode,
  type Calls,
} from "./visit";

const calls: Calls = {
  async getSession(visit) {
    const session = await visit.session();
    return session && plain(session);
  },
  async sendCode(visit, ask) {
    const email = text(ask.email, 200).toLowerCase();
    if (!isEmail(email)) return field("email", "That doesn't look like an email address");
    const { code } = await visit.go("/email-otp/send-verification-otp", { email, type: "sign-in" });
    if (code === "TOO_MANY_TRIES") return fail("That's a lot of codes. Use the newest, or wait an hour.", "too-many");
    return code ? failure(code) : ok({ again: 30 });
  },
  async checkCode(visit, ask) {
    const email = text(ask.email, 200).toLowerCase();
    const { code } = await visit.signIn(() => visit.go("/sign-in/email-otp", { email, otp: text(ask.code, 12) }));
    if (code === "TOO_MANY_TRIES")
      return fail("That's a lot of wrong codes. Wait an hour, then try again.", "too-many");
    return code ? (wrongCode(code) ?? failure(code)) : current(visit);
  },
  ...passwordCalls,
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
    const { code } = await visit.go("/delete-user", {});
    return code ? failure(code) : ok(undefined);
  },
  ...deviceCalls,
  ...teamCalls,

  async getBilling(visit) {
    const session = await inCompany(visit);
    return isFail(session) ? session : ok(await billingOf(session.company.id, session.role === "owner"));
  },
  async changePlan(visit, ask) {
    const session = await inCompany(visit, "owner");
    if (isFail(session)) return session;
    const { plan, every } = ask;
    if (!isPlan(plan) || !isEvery(every)) return fail("There is no such plan.");
    return changePlan(session.company.id, session.user.email, { plan, every });
  },
  async changeCard(visit) {
    const session = await inCompany(visit, "owner");
    return isFail(session) ? session : changeCard(session.company.id);
  },
  async cancelPlan(visit, ask) {
    const session = await inCompany(visit, "owner");
    return isFail(session) ? session : setEnding(session.company.id, true, text(ask.why, 500));
  },
  async resumePlan(visit) {
    const session = await inCompany(visit, "owner");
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
    if (error instanceof APIError && error.body?.code) return Response.json(failure(error.body.code));
    console.error(error);
    return new Response(null, { status: 500 });
  }
}
