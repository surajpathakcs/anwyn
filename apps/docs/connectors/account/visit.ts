// One call from the browser as your server sees it: who is asking, and how to say what went wrong.
import { ways } from "@/account/base";
import type { AccountApi, Company, Reason, Result, Session } from "@/account/types";
import { auth } from "./auth";
import { roleOf } from "./company";

export type Fail = Extract<Result, { ok: false }>;
export interface Answer {
  data: unknown;
  /** Better Auth's name for what went wrong, "" when nothing did. */
  code: string;
}

export const signedOut: Fail = { ok: false, reason: "signed-out" };
/** Signed in, but too long ago for this. */
export const stale: Fail = { ok: false, reason: "stale" };
export const notAllowed: Fail = { ok: false, reason: "not-allowed", message: "Only an owner or an admin can do that." };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const field = (name: string, wrong: string, reason?: Reason): Fail => ({
  ok: false,
  reason,
  errors: { [name]: wrong },
});
export const fail = (message: string, reason?: Reason): Fail => ({ ok: false, message, reason });

const messages: Record<string, Fail> = {
  UNAUTHORIZED: signedOut,
  SESSION_EXPIRED: stale,
  SESSION_NOT_FRESH: stale,
  NOT_FOUND: fail("That isn't there any more."),
  TOO_MANY_REQUESTS: fail("That's a lot of tries. Wait a minute, then try again.", "too-many"),
  TOO_MANY_TRIES: fail("That's too many tries. Get in with a code instead, or wait an hour.", "too-many"),
  WEAK_PASSWORD: field("password", "That's too easy to guess. Put a few unrelated words together."),
  LEAKED_PASSWORD: field("password", "That one has leaked from some other site. Please choose another."),
  EMAIL_NOT_VERIFIED: fail("Sign in with a code first, to show that this address is yours."),
  TOO_MANY_INVITES: fail("They've had a lot of invites. Wait an hour, then send another.", "too-many"),
  OWNERS_ONLY: fail("Only an owner can make someone else an owner.", "not-allowed"),
  BUSY: fail("Someone else is changing this just now. Please try again."),
  NO_ROOM: fail("Your plan has no room for more people."),
  NOT_PAID: fail("Your plan isn't paid for just now. Once it is, you can add people."),
  NEEDS_OWNER: fail("Others are still in your company. Make one of them the owner first."),
  YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER: fail(
    "A team needs an owner. Make someone else the owner first.",
  ),
  YOU_CANNOT_LEAVE_THE_ORGANIZATION_WITHOUT_AN_OWNER: fail("A team needs an owner. Make someone else the owner first."),
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: fail("This invite is for another address.", "wrong-account"),
  INVITATION_NOT_FOUND: fail("This invite has run out.", "expired"),
  ORGANIZATION_MEMBERSHIP_LIMIT_REACHED: fail("They have no room for more people just now. Ask whoever invited you."),
};
export function failure(code: string): Fail {
  if (code.startsWith("YOU_ARE_NOT_ALLOWED")) return notAllowed;
  const known = messages[code] as Fail | undefined;
  if (known) return known;
  console.error(`Better Auth said ${code}`);
  return fail("That didn't work. Please try again.");
}

export const text = (value: unknown, most: number): string =>
  typeof value === "string" ? value.trim().slice(0, most) : "";
export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
export const iso = (time: Date | string): string => new Date(time).toISOString();

/** Named by their code, though their status would say less. */
const ownWords = new Set(["INVALID_EMAIL_OR_PASSWORD", "TOO_MANY_TRIES"]);

/** One call from the browser: who asks, and the cookies to send back. */
export interface Visitor extends Session {
  sessionId: string;
  /** When they signed in. */
  since: Date;
}
export class Visit {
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
    const own = data?.code !== undefined && ownWords.has(data.code) ? data.code : undefined;
    return { data: null, code: own ?? byStatus[answer.status] ?? data?.code ?? `HTTP_${String(answer.status)}` };
  }

  /** Signs someone in. If they were signed in here already, that sign-in ends, so it isn't left among their devices. */
  async signIn(act: () => Promise<Answer>): Promise<Answer> {
    const earlier = await auth.api.getSession({ headers: this.headers });
    const answer = await act();
    if (!answer.code && earlier) {
      await (await auth.$context).internalAdapter.deleteSession(earlier.session.token);
    }
    return answer;
  }

  /** Calls Better Auth from inside, where the limits for strangers don't hold, and keeps the cookies. */
  async inside(call: (headers: Headers) => Promise<Response>): Promise<void> {
    const answer = await call(this.headers);
    if (!answer.ok) throw new Error(`Better Auth answered ${String(answer.status)}`);
    this.remember(answer.headers.getSetCookie());
  }

  /** So what follows in this same call is made by whoever has just signed in. */
  private remember(set: string[]): void {
    if (set.length === 0) return;
    this.cookies.push(...set);
    const jar = new Map((this.headers.get("cookie") ?? "").split("; ").map((pair) => [pair.split("=")[0], pair]));
    for (const cookie of set) jar.set(cookie.split("=")[0], cookie.split(";")[0]);
    this.headers.set("cookie", [...jar.values()].filter(Boolean).join("; "));
  }

  async session(): Promise<Visitor | null> {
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
    const credential = ways.password
      ? await (await auth.$context).internalAdapter.findCredentialAccount(user.id)
      : null;
    const company = member
      ? await adapter.findOne<Company>({ model: "organization", where: [{ field: "id", value: id ?? "" }] })
      : null;
    return {
      user: { id: user.id, name: user.name, email: user.email, hasPassword: Boolean(credential?.password) },
      company: company && { id: company.id, name: company.name },
      role: member ? roleOf(member.role) : "owner",
      sessionId: session.id,
      since: session.createdAt,
    };
  }
}

export const plain = ({ user, company, role }: Session): Session => ({ user, company, role });
export async function current(visit: Visit): Promise<Result<Session>> {
  const session = await visit.session();
  return session ? ok(plain(session)) : signedOut;
}

/** What each call does, given what the browser sent, which could be anything. */
export type Calls = {
  [Name in Exclude<keyof AccountApi, "continueWith" | "addPasskey">]: (
    visit: Visit,
    ask: Record<string, unknown>,
  ) => ReturnType<AccountApi[Name]>;
};

/** What was wrong with a code from an email, if that was it. */
export function wrongCode(code: string): Fail | null {
  if (code === "OTP_EXPIRED") return field("code", "That code has run out. Send yourself a new one.", "expired");
  if (code === "TOO_MANY_ATTEMPTS") {
    return field("code", "That's too many tries. Send yourself a new code.", "too-many");
  }
  return code === "INVALID_OTP" ? field("code", "That isn't the code we sent. Check the newest email.") : null;
}
