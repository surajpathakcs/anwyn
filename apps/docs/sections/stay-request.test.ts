import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { requestStay } from "./stay-request";

const day = (from: number): string => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
const good = {
  room: "shore",
  "stay.from": day(30),
  "stay.to": day(33),
  name: "Bea Corrin",
  email: "bea@example.com",
  message: "We come by the late ferry.",
};
const ask = (change: Record<string, string> = {}) => {
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...good, ...change })) form.set(name, value);
  return requestStay(form);
};

interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}
let sent: Sent[] = [];
let status = 200;

beforeEach(() => {
  sent = [];
  status = 200;
  process.env.RESEND_API_KEY = "re_test";
  process.env.STAY_EMAIL_TO = "owner@example.com";
  mock.method(globalThis, "fetch", (url: string, init: { headers: Record<string, string>; body: string }) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) as Record<string, unknown> });
    return Promise.resolve(new Response("{}", { status }));
  });
  mock.method(console, "warn", () => {});
});
afterEach(() => mock.restoreAll());

test("a good request is emailed to the owner, to be answered to the guest", async () => {
  assert.deepEqual(await ask(), { state: "sent" });
  const [{ url, body }] = sent;
  assert.equal(url, "https://api.resend.com/emails");
  assert.deepEqual(body.to, ["owner@example.com"]);
  assert.equal(body.reply_to, "bea@example.com");
  assert.match(String(body.text), /Shore Room .* 3 nights, £360\.\n\nWe come by the late ferry\./);
});

test("the same request twice has the same key, and another has its own", async () => {
  await ask();
  await ask();
  await ask({ name: "Someone else" });
  const [a, b, c] = sent.map(({ headers }) => headers["Idempotency-Key"]);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("what's wrong is said by field, and nothing is sent", async () => {
  const wrong: [Record<string, string>, string][] = [
    [{ room: "palace" }, "room"],
    [{ "stay.to": day(31) }, "stay.from"],
    [{ "stay.to": day(29) }, "stay.from"],
    [{ "stay.from": day(-9) }, "stay.from"],
    [{ "stay.from": "2027-02-31" }, "stay.from"],
    [{ "stay.from": "" }, "stay.from"],
    [{ name: "  " }, "name"],
    [{ email: "bea" }, "email"],
  ];
  for (const [change, field] of wrong) {
    const answer = await ask(change);
    assert.equal(answer.state, "wrong", JSON.stringify(change));
    if (answer.state === "wrong") assert.deepEqual(Object.keys(answer.errors), [field]);
  }
  assert.equal(sent.length, 0);
});

test("without a key it says so, rather than pretend", async () => {
  delete process.env.RESEND_API_KEY;
  assert.deepEqual(await ask(), { state: "unconnected" });
  assert.equal(sent.length, 0);
});

test("a refusal from the email service is a failure", async () => {
  status = 403;
  await assert.rejects(ask(), /403/);
});

test("a robot is thanked and ignored", async () => {
  assert.deepEqual(await ask({ website: "http://spam" }), { state: "sent" });
  assert.equal(sent.length, 0);
});
