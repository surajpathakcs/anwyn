import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { demo, read, reset, setMishap } from "@/account/demo";
import { trial } from "@/account/demo-billing";
import { write } from "@/account/demo-store";
import type { Result } from "@/account/types";
import { dayFrom, toPence } from "./amounts";
import {
  deleteDraft,
  getClients,
  getInvoices,
  getKeys,
  getOverview,
  makeKey,
  remind,
  revokeKey,
  saveInvoice,
  saveReminder,
  setExamples,
  setPaid,
  takeBack,
} from "./data";
import { newId } from "./ids";
import { canChange, refusal, sendRefusal, wrongWith, type Standing } from "./rules";

function good<T>(result: Result<T>): T {
  assert.ok(result.ok, JSON.stringify(result));
  return result.data;
}
const all = { search: "", filters: {}, sort: null, offset: 0, limit: 100 };
const work = { client: "Harbour Coffee", email: "maya@harbourcoffee.example", due: dayFrom(14) };
/** A form that was opened afresh: each has an id of its own. */
const fresh = () => ({ id: newId(), ...work, lines: [{ what: "Menu", amount: 12_000 }] });

let company = 0;
async function enter(): Promise<void> {
  company += 1;
  const email = `robin${String(company)}@farland.test`;
  good(await demo.sendCode({ email }));
  good(await demo.checkCode({ email, code: read().code?.value ?? "" }));
  await demo.saveProfile({ name: "Robin Hale" });
  good(await demo.createCompany({ name: "Farland", size: "2 to 10", use: "Work" }));
}

describe("the pretend books", () => {
  beforeEach(async () => {
    reset();
    await enter();
  });

  it("start empty, and the first step is behind you once an invoice of your own has gone", async () => {
    assert.equal(good(await getOverview()).count, 0);
    good(await setExamples(true));
    good(await saveInvoice(fresh(), false));
    assert.equal(good(await getOverview()).start.hasSent, false);
    good(await saveInvoice(fresh(), true));
    assert.equal(good(await getOverview()).start.hasSent, true);
  });

  it("keep a draft that's half done, and send only one that's whole", async () => {
    const half = good(await saveInvoice({ id: newId(), client: "Fern", email: "", due: "", lines: [] }, false));
    const sent = await saveInvoice(
      { id: half.id, client: "Fern", email: "x", due: dayFrom(-1), lines: [{ what: "", amount: 0 }] },
      true,
    );
    assert.ok(!sent.ok);
    assert.deepEqual(Object.keys(sent.errors ?? {}), ["email", "what-0", "amount-0", "due"]);
    const whole = good(await saveInvoice({ ...fresh(), id: half.id }, true));
    assert.equal(whole.number, half.number);
    assert.equal(good(await getInvoices(all)).total, 1);
    // What has gone can't be changed or thrown away.
    assert.equal((await saveInvoice({ ...fresh(), id: half.id, client: "Someone else" }, true)).ok, false);
    good(await deleteDraft(half.id));
    assert.equal(good(await getInvoices(all)).total, 1);
  });

  it("make one invoice of a form that is sent twice", async () => {
    const form = fresh();
    good(await saveInvoice(form, false));
    const first = good(await saveInvoice(form, true));
    assert.deepEqual(good(await saveInvoice(form, true)), first);
    assert.equal((await saveInvoice(form, false)).ok, false);
    assert.equal(good(await getInvoices(all)).total, 1);
  });

  it("never keep a price that couldn't be read as nothing", async () => {
    for (const send of [false, true]) {
      const answer = await saveInvoice({ ...fresh(), lines: [{ what: "Menu", amount: toPence("1240.505") }] }, send);
      assert.ok(!answer.ok);
      assert.deepEqual(answer.errors, { "amount-0": "Write it like 1,240.50" });
    }
    assert.equal(good(await getInvoices(all)).total, 0);
  });

  it("know a client by the address that was used last", async () => {
    good(await saveInvoice({ ...fresh(), email: "old@harbourcoffee.example" }, true));
    good(await saveInvoice({ ...fresh(), email: "new@harbourcoffee.example" }, true));
    good(await saveInvoice({ ...fresh(), email: "" }, false));
    assert.deepEqual(good(await getClients()), [{ name: "Harbour Coffee", email: "new@harbourcoffee.example" }]);
  });

  it("work over plain http, where a browser has no randomUUID", async (t) => {
    t.mock.method(crypto, "randomUUID", () => assert.fail("asked for a randomUUID"));
    good(await saveInvoice(fresh(), true));
    good(await setExamples(true));
    good(await makeKey("Website"));
  });

  it("send three a month on Solo, and keep the fourth as a draft", async () => {
    write({ billing: { ...trial("solo"), status: "active" } });
    good(await setExamples(true));
    for (let i = 0; i < 3; i++) good(await saveInvoice(fresh(), true));
    const fourth = await saveInvoice(fresh(), true);
    assert.ok(!fourth.ok && "isPlan" in fourth && /3 invoices a month/.test(fourth.message ?? ""));
    good(await saveInvoice(fresh(), false));
  });

  it("can be looked at but not changed once the plan has ended", async () => {
    const { id } = good(await saveInvoice(fresh(), true));
    const { key } = good(await makeKey("Website"));
    write({ billing: { ...trial(), status: "ended" } });
    const changes = [
      saveInvoice(fresh(), true),
      saveInvoice(fresh(), false),
      setPaid(id, true),
      remind([id]),
      deleteDraft(id),
      saveReminder("Hello"),
      makeKey("Another"),
    ];
    for (const answer of await Promise.all(changes)) assert.ok(!answer.ok && "isPlan" in answer);
    assert.equal(good(await getInvoices(all)).total, 1);
    // What only stops something is never refused.
    good(await revokeKey(key.id));
    good(await takeBack([]));
  });

  it("remind only those who are late, once a day, and take it back", async () => {
    good(await setExamples(true));
    const { rows } = good(await getInvoices(all));
    const { before } = good(await remind(rows.map(({ id }) => id)));
    assert.ok(before.length > 0);
    assert.ok(before.every(({ status, reminded }) => status === "late" && reminded !== dayFrom()));
    assert.deepEqual(good(await remind(rows.map(({ id }) => id))).before, []);
    good(await takeBack(before));
    assert.deepEqual(good(await getInvoices(all)).rows, rows);
  });

  it("count what is paid, and what isn't after all", async () => {
    const { id, total } = good(await saveInvoice(fresh(), true));
    good(await setPaid(id, true));
    const paid = good(await getOverview());
    assert.deepEqual([paid.paidThisMonth, paid.owed], [total, 0]);
    good(await setPaid(id, false));
    const owed = good(await getOverview());
    assert.deepEqual([owed.paidThisMonth, owed.owed], [0, total]);
  });

  it("search, filter and order a page at a time", async () => {
    good(await setExamples(true));
    const late = good(
      await getInvoices({
        ...all,
        filters: { status: { kind: "choice", values: ["late"] } },
        sort: { column: "total", direction: "desc" },
        limit: 2,
      }),
    );
    assert.equal(late.rows.length, 2);
    assert.ok(late.total > 2 && late.rows[0].total >= late.rows[1].total);
    assert.ok(late.rows.every(({ status }) => status === "late"));
    const harbour = good(await getInvoices({ ...all, search: "harbour" }));
    assert.ok(harbour.total > 0 && harbour.rows.every(({ client }) => client === "Harbour Coffee"));
  });

  it("show a key once, and forget it when it's revoked", async () => {
    const { key, secret } = good(await makeKey("Website"));
    assert.ok(secret.endsWith(key.hint.slice(-4)));
    assert.ok(!JSON.stringify(good(await getKeys())).includes(secret));
    good(await revokeKey(key.id));
    assert.deepEqual(good(await getKeys()), []);
  });

  it("belong to one company, and close with the session", async () => {
    good(await saveInvoice(fresh(), true));
    setMishap("end", true);
    const ended = await getInvoices(all);
    assert.ok(!ended.ok && ended.reason === "signed-out");
    await enter();
    assert.equal(good(await getOverview()).count, 0);
  });
});

it("reads an amount as people type it, and never guesses", () => {
  assert.deepEqual(["£1,250.50", "80", "1,234,567", "0.5"].map(toPence), [125_050, 8_000, 123_456_700, 50]);
  for (const typed of ["", "abc", "1.234", "1240.505", "12,50", "1,24,000", "1,2345", ",500", "-5"])
    assert.equal(toPence(typed), null, typed);
});

it("lets a missed payment be put right in time, and then holds still", () => {
  const missed = (until: string): Standing => ({ plan: "team", status: "past-due", until });
  assert.ok(canChange(missed(dayFrom(3))) && canChange(missed(dayFrom())));
  assert.match(refusal(missed(dayFrom(-1)))?.message ?? "", /look but not change/);
  assert.equal(refusal({ plan: "team", status: "active", until: dayFrom(9) }), null);
  assert.equal(sendRefusal({ plan: "team", status: "active", until: dayFrom(9) }, 400), null);
  assert.ok(sendRefusal({ plan: "solo", status: "trial", until: dayFrom(9) }, 3));
  assert.deepEqual(wrongWith({ id: "1", client: "", email: "", due: "", lines: [] }, false), {
    client: "Who is it for?",
  });
});
