import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ways } from "./base";
import { colleagues, demo, failRenewal, pretendToPay, read, reset, setMishap } from "./demo";
import { trial } from "./demo-billing";
import { write } from "./demo-store";
import { passwordProblem } from "./password";
import type { Result } from "./types";

function good<T>(result: Result<T>): T {
  assert.ok(result.ok, JSON.stringify(result));
  return result.data;
}
async function enter(email: string) {
  good(await demo.sendCode({ email }));
  return good(await demo.checkCode({ email, code: read().code?.value ?? "" }));
}
async function start(email = "robin@farland.test") {
  await enter(email);
  await demo.saveProfile({ name: "Robin Hale" });
  return good(await demo.createCompany({ name: "Farland", size: "2 to 10", use: "Work" }));
}

const secret = "seven grey herons at dusk";
const link = (): string => new URL(read().mail?.link ?? "", "http://x").searchParams.get("token") ?? "";
const reasonOf = (result: Result<unknown>) => (result.ok ? "ok" : result.reason);

describe("the pretend account backend", () => {
  beforeEach(reset);

  it("signs in by a code, once, and gives an account back", async () => {
    const wrong = await demo.sendCode({ email: "robin" });
    assert.ok(!wrong.ok && wrong.errors?.email);
    good(await demo.sendCode({ email: " Robin@Farland.test " }));
    const code = read().code?.value ?? "";
    const other = await demo.checkCode({ email: "robin@farland.test", code: code === "111111" ? "222222" : "111111" });
    assert.ok(!other.ok && other.errors?.code && !other.reason);
    assert.equal(good(await demo.checkCode({ email: "robin@farland.test", code })).company, null);
    const twice = await demo.checkCode({ email: "robin@farland.test", code });
    assert.equal(!twice.ok && twice.reason, "expired");
  });

  it("stops after five wrong codes", async () => {
    good(await demo.sendCode({ email: "robin@farland.test" }));
    const reasons: unknown[] = [];
    for (let i = 0; i < 5; i++) {
      const result = await demo.checkCode({ email: "robin@farland.test", code: "000000" });
      reasons.push(result.ok ? "in" : result.reason);
    }
    assert.deepEqual(reasons, [undefined, undefined, undefined, undefined, "too-many"]);
  });

  it("sends the good invites and says what's wrong with the others", async () => {
    await start();
    const result = await demo.invite({ emails: ["isla@farland.test", "nope", "robin@farland.test"], role: "member" });
    assert.deepEqual(!result.ok && Object.keys(result.errors ?? {}), ["nope", "robin@farland.test"]);
    assert.deepEqual(
      good(await demo.getTeam()).invites.map(({ email }) => email),
      ["isla@farland.test"],
    );
    const small = await demo.changePlan({ plan: "solo", every: "month" });
    assert.ok(!small.ok && small.message);
  });

  it("takes a declined card without losing the plan, then a payment, then an ending", async () => {
    await start();
    assert.match(good(await demo.changePlan({ plan: "team", every: "year" })).to ?? "", /plan=team&every=year/);
    setMishap("decline", true);
    const ask = { plan: "team", every: "year", cardOnly: false } as const;
    assert.equal((await pretendToPay(ask)).ok, false);
    assert.equal(good(await demo.getBilling()).status, "trial");
    good(await pretendToPay(ask));
    const paid = good(await demo.getBilling());
    assert.deepEqual([paid.status, paid.invoices[0].amount], ["active", 29_000]);
    assert.equal(good(await demo.cancelPlan({ why: "" })).status, "ending");
    assert.equal(good(await demo.resumePlan()).status, "active");
    failRenewal();
    assert.equal(good(await demo.getBilling()).status, "past-due");
  });

  it("has nothing to cancel in a trial, and no card to add before a plan is chosen", async () => {
    await start();
    for (const call of [demo.cancelPlan({ why: "" }), demo.resumePlan(), demo.changeCard()]) {
      const refused = await call;
      assert.ok(!refused.ok && refused.message);
    }
    assert.equal(good(await demo.getBilling()).status, "trial");
  });

  it("can be overdue and ending at once, and a new card settles only what's owed", async () => {
    await start();
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: false }));
    failRenewal();
    const stands = async () => {
      const { status, isEnding } = good(await demo.getBilling());
      return [status, Boolean(isEnding)];
    };
    good(await demo.cancelPlan({ why: "" }));
    assert.deepEqual(await stands(), ["past-due", true]);
    good(await demo.resumePlan());
    assert.deepEqual(await stands(), ["past-due", false]);
    const { until } = good(await demo.cancelPlan({ why: "" }));
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: true }));
    assert.deepEqual(await stands(), ["ending", true]);
    assert.equal(good(await demo.getBilling()).until, until);
    write({ billing: { ...good(await demo.getBilling()), status: "past-due", until: "2020-01-01" } });
    assert.deepEqual(await stands(), ["ended", false]);
  });

  it("won't delete the only owner while others are there, until one of them owns it too", async () => {
    const { user } = await start();
    write({ members: colleagues() });
    const refused = await demo.deleteAccount({ email: user.email });
    assert.match(refused.ok ? "" : (refused.message ?? ""), /owner first/);
    assert.equal(read().session?.user.email, user.email);
    good(await demo.changeRole({ id: "m3", role: "owner" }));
    good(await demo.deleteAccount({ email: user.email }));
    assert.equal(read().session, null);
  });

  it("lets only an owner make, change or remove an owner", async () => {
    await enter("robin@farland.test");
    good(await demo.acceptInvitation({ token: "welcome" }));
    write({ session: { ...(read().session ?? assert.fail()), role: "admin" } });
    assert.equal(reasonOf(await demo.changeRole({ id: "m2", role: "owner" })), "not-allowed");
    write({ members: colleagues().map((one) => (one.id === "m2" ? { ...one, role: "owner" } : one)) });
    assert.equal(reasonOf(await demo.changeRole({ id: "m2", role: "member" })), "not-allowed");
    assert.equal(reasonOf(await demo.removeMember({ id: "m2" })), "not-allowed");
    good(await demo.changeRole({ id: "m3", role: "admin" }));
  });

  it("keeps an invite to the person it was sent to", async () => {
    await enter("robin@farland.test");
    const other = await demo.acceptInvitation({ token: "someone" });
    assert.equal(!other.ok && other.reason, "wrong-account");
    assert.equal(good(await demo.acceptInvitation({ token: "welcome" })).company?.name, "Northlight");
    assert.equal((await demo.getInvitation({ token: "welcome" }))?.state, "used");
    const plan = await demo.changePlan({ plan: "studio", every: "month" });
    assert.equal(!plan.ok && plan.reason, "not-allowed");
  });

  it("shows the card and the invoices to the owner alone, and lets nobody else change the plan", async () => {
    await enter("robin@farland.test");
    good(await demo.acceptInvitation({ token: "welcome" }));
    const { status, card, invoices } = good(await demo.getBilling());
    assert.deepEqual([status, card, invoices], ["active", null, []]);
    const calls = [
      demo.changePlan({ plan: "studio", every: "month" }),
      demo.changeCard(),
      demo.cancelPlan({ why: "" }),
      demo.resumePlan(),
    ];
    assert.deepEqual(
      (await Promise.all(calls)).map(reasonOf),
      calls.map(() => "not-allowed"),
    );
  });

  it("lets nobody new in, or change the plan, while a payment is missing", async () => {
    await start();
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: false }));
    const { invites } = good(await demo.invite({ emails: ["isla@farland.test"], role: "member" }));
    failRenewal();
    assert.equal((await demo.invite({ emails: ["tomas@farland.test"], role: "member" })).ok, false);
    assert.equal((await demo.resendInvite({ id: invites[0].id })).ok, false);
    assert.equal((await demo.changePlan({ plan: "studio", every: "month" })).ok, false);
    assert.equal(good(await demo.getTeam()).invites.length, 1);
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: true }));
    good(await demo.invite({ emails: ["tomas@farland.test"], role: "member" }));
  });

  it("ends a trial or a stopped plan by itself, and a new card alone doesn't start it again", async () => {
    await start();
    const at = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
    write({ billing: { ...trial(), until: at(0) } });
    assert.equal(good(await demo.getBilling()).status, "trial");
    write({ billing: { ...trial(), until: at(-2) } });
    assert.equal(good(await demo.getBilling()).status, "ended");
    assert.equal((await demo.invite({ emails: ["isla@farland.test"], role: "member" })).ok, false);
    assert.equal((await demo.cancelPlan({ why: "" })).ok, false);
    assert.equal((await demo.resumePlan()).ok, false);
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: true }));
    assert.equal(good(await demo.getBilling()).status, "ended");
    assert.match(good(await demo.changePlan({ plan: "team", every: "month" })).to ?? "", /pay/);
    good(await pretendToPay({ plan: "team", every: "month", cardOnly: false }));
    assert.equal(good(await demo.getBilling()).status, "active");
    write({ billing: { ...trial(), status: "ending", until: at(-1) } });
    assert.equal(good(await demo.getBilling()).status, "ended");
  });

  it("works without what only https brings, as on a phone looking at your laptop", async (t) => {
    t.mock.method(crypto, "randomUUID", () => assert.fail("not there over plain http"));
    await start();
    good(await demo.addPasskey());
    good(await demo.savePassword({ password: secret }));
    good(await demo.sendReset({ email: "robin@farland.test" }));
    good(await demo.resetPassword({ token: link(), password: "a kettle, a lamp, a door" }));
  });

  it("lists passkeys and removes one after a recent sign-in, and a new password leaves them be", async () => {
    await start();
    assert.deepEqual(good(await demo.listPasskeys()), []);
    good(await demo.addPasskey());
    good(await demo.addPasskey());
    good(await demo.sendReset({ email: "robin@farland.test" }));
    good(await demo.resetPassword({ token: link(), password: secret }));
    const [first, second] = good(await demo.listPasskeys());
    setMishap("stale", true);
    assert.equal(reasonOf(await demo.removePasskey({ id: first.id })), "stale");
    assert.deepEqual(good(await demo.removePasskey({ id: first.id })), [second]);
    assert.equal(read().mail?.subject, "A passkey was removed");
    await enter("isla@farland.test");
    assert.deepEqual(good(await demo.listPasskeys()), []);
  });

  it("breaks when the connection drops, and says when the session has ended", async () => {
    await start();
    setMishap("offline", true);
    await assert.rejects(demo.getTeam());
    setMishap("offline", false);
    setMishap("end", true);
    const result = await demo.saveProfile({ name: "R" });
    assert.equal(!result.ok && result.reason, "signed-out");
  });

  it("answers alike for a wrong password and an address it doesn't know, and locks both after ten", async () => {
    await start();
    good(await demo.savePassword({ password: secret }));
    const wrong = await demo.checkPassword({ email: "robin@farland.test", password: "not this one" });
    assert.deepEqual(wrong, await demo.checkPassword({ email: "nobody@farland.test", password: "not this one" }));
    assert.ok(!wrong.ok && wrong.errors?.password);
    const session = good(await demo.checkPassword({ email: " Robin@Farland.test", password: secret }));
    assert.deepEqual([session.user.hasPassword, session.company?.name], [true, "Farland"]);
    for (const email of ["robin@farland.test", "nobody@farland.test"]) {
      for (let i = 0; i < 10; i++) await demo.checkPassword({ email, password: "not this one" });
      assert.equal(reasonOf(await demo.checkPassword({ email, password: secret })), "too-many");
    }
    await enter("robin@farland.test");
  });

  it("changes a password only for someone who knows it, and a first one only after a recent sign-in", async () => {
    await start();
    setMishap("stale", true);
    assert.equal(reasonOf(await demo.savePassword({ password: secret })), "stale");
    assert.equal(good(await demo.savePassword({ password: secret })).user.hasPassword, true);
    assert.equal(good(await demo.listDevices()).length, 3);
    const next = "a kettle, a lamp, a door";
    for (const current of [undefined, "a guess"]) {
      const result = await demo.savePassword({ current, password: next });
      assert.ok(!result.ok && result.errors?.current);
    }
    good(await demo.savePassword({ current: secret, password: next }));
    assert.equal(good(await demo.listDevices()).length, 1);
    assert.equal(JSON.stringify(read()).includes(next), false);
  });

  it("resets a password by a link that works once, and even when locked out", async () => {
    await start();
    good(await demo.savePassword({ password: secret }));
    setMishap("tries", true);
    assert.equal(reasonOf(await demo.checkPassword({ email: "robin@farland.test", password: secret })), "too-many");
    const known = await demo.sendReset({ email: "robin@farland.test" });
    const token = link();
    assert.deepEqual(known, await demo.sendReset({ email: "nobody@farland.test" }));
    assert.equal(link(), "");
    good(await demo.sendReset({ email: "robin@farland.test" }));
    const other = link();
    assert.equal(good(await demo.openReset({ token })).email, "robin@farland.test");
    const short = await demo.resetPassword({ token, password: "short" });
    assert.ok(!short.ok && short.errors?.password);
    good(await demo.resetPassword({ token, password: "a kettle, a lamp, a door" }));
    for (const spent of [token, other]) {
      assert.equal(reasonOf(await demo.resetPassword({ token: spent, password: secret })), "used");
    }
    good(await demo.checkPassword({ email: "robin@farland.test", password: "a kettle, a lamp, a door" }));
    setMishap("reset", true);
    good(await demo.sendReset({ email: "robin@farland.test" }));
    assert.equal(reasonOf(await demo.openReset({ token: link() })), "expired");
    assert.equal(reasonOf(await demo.openReset({ token: "nonsense" })), undefined);
  });

  it("moves an account to an address that's proved, tells the old one, and keeps the password", async () => {
    await enter("isla@farland.test");
    await start();
    good(await demo.savePassword({ password: secret }));
    good(await demo.sendReset({ email: "robin@farland.test" }));
    const old = link();
    const same = await demo.sendEmailChange({ email: "Robin@farland.test" });
    assert.ok(!same.ok && same.errors?.email);
    const free = await demo.sendEmailChange({ email: "robin@new.test" });
    const code = read().code?.value ?? "";
    assert.equal(reasonOf(await demo.checkCode({ email: "robin@new.test", code })), "expired");
    good(await demo.sendEmailChange({ email: "robin@new.test" }));
    const moved = good(await demo.changeEmail({ email: "robin@new.test", code: read().code?.value ?? "" }));
    assert.deepEqual([moved.user.email, moved.company?.name], ["robin@new.test", "Farland"]);
    assert.equal(read().mail?.to, "robin@farland.test");
    assert.equal(reasonOf(await demo.openReset({ token: old })), "used");
    good(await demo.checkPassword({ email: "robin@new.test", password: secret }));
    assert.deepEqual(free, await demo.sendEmailChange({ email: "isla@farland.test" }));
    assert.equal(read().mail?.code, undefined);
  });

  it("has no passwords once they're switched off", async (t) => {
    await start();
    t.after(() => (ways.password = true));
    ways.password = false;
    const calls = [
      demo.checkPassword({ email: "robin@farland.test", password: secret }),
      demo.sendReset({ email: "robin@farland.test" }),
      demo.openReset({ token: "any" }),
      demo.resetPassword({ token: "any", password: secret }),
      demo.savePassword({ password: secret }),
    ];
    assert.deepEqual(
      (await Promise.all(calls)).map(reasonOf),
      calls.map(() => "not-allowed"),
    );
  });
});

describe("a new password", () => {
  const email = "robin@farland.test";
  it("may be any long enough words, in any script", () => {
    for (const fine of [
      secret,
      "correct horse battery",
      "ёжик в тумане идёт",
      "my password is not password",
      "🦔🌲🦊🌊🪨🌾🐚🍂🪵🌙🦉🌧️🔥🍄⛰️",
    ]) {
      assert.equal(passwordProblem(fine, email), null, fine);
    }
  });
  it("may not be short, or what a stranger would try first", () => {
    const bad = {
      "": /choose/,
      "fourteen chars": /14 characters/,
      "123456789012345": /first/,
      qwertyuiopasdfgh: /first/,
      Password12345678: /first/,
      aaaaaaaaaaaaaaaa: /first/,
      "abc-abc-abc-abc-": /first/,
      "robin@farland.test": /email/,
      "Farland Farland 2026": /first|email/,
      ["long ".repeat(50)]: /200/,
    };
    for (const [password, said] of Object.entries(bad))
      assert.match(passwordProblem(password, email) ?? "", said, password);
  });
});
