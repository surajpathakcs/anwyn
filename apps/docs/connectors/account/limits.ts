// Counts tries against an address or a person, wherever they come from. Better Auth's own limits go by network, which a
// stranger can change. Both keep their counts in the same table.
import { APIError } from "better-auth/api";
import type { AuthContext } from "better-auth";

/** What is needed of the database. */
export type Adapter = Pick<AuthContext["adapter"], "create" | "deleteMany" | "incrementOne" | "update">;
const HOUR = 3_600_000;
const model = "rateLimit";
const byKey = (key: string) => ({ field: "key", value: key });

/** Counts one, and refuses when there have been `most` within the hours. `lastRequest` holds when the count ends. */
export async function takeTry(adapter: Adapter, key: string, most: number, hours = 1): Promise<void> {
  const now = Date.now();
  await adapter.deleteMany({ model, where: [byKey(key), { field: "lastRequest", operator: "lt", value: now }] });
  // The database counts, so tries made at the same moment can't slip through together.
  const count = () =>
    adapter.incrementOne({
      model,
      where: [byKey(key), { field: "count", operator: "lt", value: most }],
      increment: { count: 1 },
    });
  if (await count()) return;
  // Each key has one row, so this fails when there is one: made by another try just now, or full.
  const made = await adapter
    .create({ model, data: { key, count: 1, lastRequest: now + hours * HOUR } })
    .catch(() => null);
  if (made ?? (await count())) return;
  throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY_TRIES", message: "Too many tries" });
}
/** Takes one back, for a try that turned out right. The wrong ones before it still count. */
export async function giveBack(adapter: Adapter, key: string): Promise<void> {
  await adapter.incrementOne({
    model,
    where: [byKey(key), { field: "count", operator: "gt", value: 0 }],
    increment: { count: -1 },
  });
}
export async function clearTries(adapter: Adapter, key: string): Promise<void> {
  await adapter.deleteMany({ model, where: [byKey(key)] });
}

/** How long a turn lasts if whoever has it goes quiet, such as when a server stops. While they're at work it's renewed. */
const TURN = 30_000;
const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

/**
 * Waits until nothing else is changing this company, then keeps others waiting until the function it gives is called. What
 * is counted before a change, such as seats and owners, is then still true when the change is made.
 */
export async function takeTurn(adapter: Adapter, company: string): Promise<() => Promise<void>> {
  const key = `turn:${company}`;
  const giveUp = Date.now() + 10_000;
  while (Date.now() < giveUp) {
    const now = Date.now();
    await adapter.deleteMany({ model, where: [byKey(key), { field: "lastRequest", operator: "lt", value: now }] });
    const turn = await adapter
      .create<Record<string, unknown>, { id: string }>({ model, data: { key, count: 1, lastRequest: now + TURN } })
      .catch(() => null);
    if (turn) {
      const mine = [{ field: "id", value: turn.id }];
      const renewal = setInterval(() => {
        const update = { lastRequest: Date.now() + TURN };
        adapter.update({ model, where: mine, update }).catch(console.error);
      }, TURN / 3);
      return async () => {
        clearInterval(renewal);
        await adapter.deleteMany({ model, where: mine });
      };
    }
    await pause(30 + Math.random() * 50);
  }
  throw new APIError("CONFLICT", { code: "BUSY", message: "Something else is changing this company" });
}
export async function inTurn<T>(adapter: Adapter, company: string, act: () => Promise<T>): Promise<T> {
  const done = await takeTurn(adapter, company);
  try {
    return await act();
  } finally {
    await done();
  }
}
