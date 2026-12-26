import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { demo, failRenewal, pretendToPay, read, reset, setMishap } from "./demo";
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

  it("keeps an invite to the person it was sent to", async () => {
    await enter("robin@farland.test");
    const other = await demo.acceptInvitation({ token: "someone" });
    assert.equal(!other.ok && other.reason, "wrong-account");
    assert.equal(good(await demo.acceptInvitation({ token: "welcome" })).company?.name, "Northlight");
    assert.equal((await demo.getInvitation({ token: "welcome" }))?.state, "used");
    const plan = await demo.changePlan({ plan: "studio", every: "month" });
    assert.equal(!plan.ok && plan.reason, "not-allowed");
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
});
