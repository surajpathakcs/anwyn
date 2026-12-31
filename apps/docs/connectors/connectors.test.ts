import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { sendMessage } from "./contact-message";
import { sendFeedback } from "./feedback-note";
import { requestStay } from "./stay-request";

const day = (from: number): string => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
const good = {
  room: "shore",
  from: day(30),
  to: day(33),
  name: "Bea Corrin",
  email: "bea@example.com",
  message: "We come by the late ferry.",
};
const ask = (change: Record<string, unknown> = {}) => requestStay({ ...good, ...change } as typeof good);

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
  process.env.EMAIL_TO = "owner@example.com";
  mock.method(globalThis, "fetch", (url: string, init: { headers: Record<string, string>; body: string }) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) as Record<string, unknown> });
    return Promise.resolve(new Response("{}", { status }));
  });
  mock.method(console, "warn", () => {});
});
afterEach(() => mock.restoreAll());

test("a good request is emailed to the owner, to be answered to the guest", async () => {
  assert.equal(await ask(), undefined);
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
  const wrong: [Record<string, unknown>, string][] = [
    [{ room: "palace" }, "room"],
    [{ to: day(31) }, "from"],
    [{ to: day(29) }, "from"],
    [{ from: day(-9) }, "from"],
    [{ from: "2027-02-31" }, "from"],
    [{ from: "" }, "from"],
    [{ name: "  " }, "name"],
    [{ email: "bea" }, "email"],
    [{ email: { $ne: "" } }, "email"],
  ];
  for (const [change, field] of wrong) {
    const answer = await ask(change);
    assert.deepEqual(Object.keys(answer?.errors ?? {}), [field], JSON.stringify(change));
  }
  assert.equal(sent.length, 0);
});

test("without a key it says so, rather than pretend", async () => {
  delete process.env.RESEND_API_KEY;
  assert.match((await ask())?.message ?? "", /nothing was sent/);
  assert.equal(sent.length, 0);
});

test("a refusal from the email service is a failure", async () => {
  status = 403;
  await assert.rejects(ask(), /403/);
});

test("a message is emailed too, once it's whole", async () => {
  const message = { need: "Prints", name: "Bea", email: "bea@example.com", message: "Two of the ridge, please." };
  assert.deepEqual(Object.keys((await sendMessage({ ...message, message: " " }))?.errors ?? {}), ["message"]);
  assert.equal(await sendMessage(message), undefined);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.subject, "Bea: Prints");
  assert.equal(sent[0].body.reply_to, "bea@example.com");
});

test("feedback is emailed with its page, and can only be answered if there's an address", async () => {
  const note = { kind: "Idea", message: "A darker dark\nplease", email: "", page: "/settings" };
  assert.equal(await sendFeedback(note), undefined);
  assert.equal(await sendFeedback({ ...note, email: "bea@example.com" }), undefined);
  assert.equal(sent[0].body.subject, "Idea: A darker dark");
  assert.equal(sent[0].body.reply_to, undefined);
  assert.match(String(sent[0].body.text), /Page: \/settings/);
  assert.equal(sent[1].body.reply_to, "bea@example.com");
  assert.deepEqual(Object.keys((await sendFeedback({ ...note, message: " ", email: "bea" }))?.errors ?? {}), [
    "message",
    "email",
  ]);
});
