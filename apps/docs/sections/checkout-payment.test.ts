import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPayment, type Answer } from "./checkout-payment";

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

describe("a payment", () => {
  it("repeats the same order under the same key until there is an answer", async () => {
    const { asked, charge } = server("error", "silence", { paid: "1" });
    const pay = createPayment(charge, 10);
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
    const pay = createPayment(charge);
    assert.deepEqual(await pay(order("a")), { refused: { card: "No" } });
    await pay(order("b"));
    await pay(order("c"));
    assert.deepEqual(
      asked.map(({ card }) => card),
      ["a", "b", "c"],
    );
    assert.equal(new Set(asked.map(({ key }) => key)).size, 3);
  });
});
