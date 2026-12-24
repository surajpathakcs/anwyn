import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkCard, createPayment, type Answer } from "./checkout-payment";

const order = (card: string): FormData => {
  const data = new FormData();
  data.set("card", card);
  return data;
};

/** A server that answers from a script, and remembers what it was asked. */
function server(...script: (Answer | "silence" | "error")[]) {
  const asked: { card: unknown; key: string }[] = [];
  const charge = (data: FormData, key: string): Promise<Answer> => {
    asked.push({ card: data.get("card"), key });
    const next = script.shift();
    if (next === "silence") return new Promise(() => undefined);
    if (next === "error" || !next) return Promise.reject(new Error("offline"));
    return Promise.resolve(next);
  };
  return { asked, charge };
}

const never = (): Promise<void> => Promise.reject(new Error("not asked for"));

describe("a payment", () => {
  it("repeats the same order under the same key until there is an answer", async () => {
    const { asked, charge } = server("error", "silence", { paid: "1" });
    const { pay } = createPayment(charge, never, 10);
    await assert.rejects(pay(order("a")), /offline/);
    await assert.rejects(pay(order("b")), /No answer in time/);
    assert.deepEqual(await pay(order("c")), { paid: "1" });
    assert.deepEqual(
      asked.map(({ card }) => card),
      ["a", "a", "a"],
    );
    assert.equal(new Set(asked.map(({ key }) => key)).size, 1);
  });

  it("starts afresh once it was refused or paid", async () => {
    const { asked, charge } = server({ refused: { card: "No" } }, { paid: "1" }, { paid: "2" });
    const { pay } = createPayment(charge, never);
    assert.deepEqual(await pay(order("a")), { refused: { card: "No" } });
    await pay(order("b"));
    await pay(order("c"));
    assert.deepEqual(
      asked.map(({ card }) => card),
      ["a", "b", "c"],
    );
    assert.equal(new Set(asked.map(({ key }) => key)).size, 3);
  });

  it("lets go of the order only once it's surely cancelled", async () => {
    const { asked, charge } = server("error", "error", { paid: "1" });
    const cancelled: string[] = [];
    let offline = true;
    const { pay, cancel } = createPayment(charge, (key) => {
      if (offline) return Promise.reject(new Error("offline"));
      cancelled.push(key);
      return Promise.resolve();
    });
    await assert.rejects(pay(order("a")));
    await assert.rejects(cancel());
    await assert.rejects(pay(order("b")));
    offline = false;
    await cancel();
    await pay(order("c"));
    assert.deepEqual(
      asked.map(({ card }) => card),
      ["a", "a", "c"],
    );
    assert.deepEqual(cancelled, [asked[0].key]);
    assert.notEqual(asked[2].key, asked[0].key);
  });
});

describe("a card typed by hand", () => {
  const card = (number: string, expires: string, code: string): FormData => {
    const data = new FormData();
    data.set("number", number);
    data.set("expires", expires);
    data.set("code", code);
    return data;
  };
  const december = new Date(2026, 11, 24);

  it("takes spaces and slashes as they come, until the end of its last month", () => {
    assert.deepEqual(checkCard(card("4242 4242 4242 4242", "12 / 26", "123"), december), {});
    assert.deepEqual(checkCard(card("4242-4242-4242-4242", "0829", "1234"), december), {});
  });

  it("takes a date however it's written", () => {
    for (const date of ["8/30", "08/2030", "8 / 2030", "0830", "08-30", "1/30", "11/30", "1130"]) {
      assert.deepEqual(checkCard(card("4242424242424242", date, "123"), december), {}, date);
    }
    for (const date of ["", "13/30", "00/30", "2030", "8/3", "8/20301"]) {
      assert.ok(checkCard(card("4242424242424242", date, "123"), december).expires, date);
    }
  });

  it("says what is wrong", () => {
    assert.deepEqual(Object.keys(checkCard(card("1234", "13/29", "1"), december)), ["number", "expires", "code"]);
    assert.deepEqual(checkCard(card("4242424242424242", "11/26", "123"), december), {
      expires: "This card has expired",
    });
  });
});
