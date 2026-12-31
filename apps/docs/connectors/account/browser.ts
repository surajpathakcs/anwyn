// Knows a browser that has signed in to an address before, by a signed cookie. It opens nothing. It only gives that browser
// tries of its own, so a stranger who uses up everyone else's can't lock the person out. OWASP calls these device cookies:
// https://community.owasp.org/Slow_Down_Online_Guessing_Attacks_with_Device_Cookies
import type { GenericEndpointContext } from "better-auth";

const YEAR = 365 * 24 * 60 * 60;
const secretOf = (ctx: GenericEndpointContext): string => `known-browser:${ctx.context.secret}`;
const cookieOf = (ctx: GenericEndpointContext) => ctx.context.createAuthCookie("known_browser", { maxAge: YEAR });

/** The address, scrambled, so the cookie doesn't show who has been here. */
async function scramble(email: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  return Buffer.from(hash).toString("base64url");
}
/** This browser's own name, if it has signed in to this address before, or "". */
export async function knownBrowser(ctx: GenericEndpointContext, email: string): Promise<string> {
  const held = await ctx.getSignedCookie(cookieOf(ctx).name, secretOf(ctx));
  const [name, whose] = (held || "").split(".");
  return whose && whose === (await scramble(email)) ? name : "";
}
/** After every sign-in. The name is new each time, so an old copy of the cookie is worth no more than it was. */
export async function rememberBrowser(ctx: GenericEndpointContext, email: string): Promise<void> {
  const { name, attributes } = cookieOf(ctx);
  await ctx.setSignedCookie(name, `${crypto.randomUUID()}.${await scramble(email)}`, secretOf(ctx), attributes);
}
