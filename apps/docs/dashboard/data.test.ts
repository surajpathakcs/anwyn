import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import * as data from "./data";

afterEach(() => {
  data.pretend.down = false;
});
const ask = { search: "", filters: {}, sort: null, offset: 0, limit: 500 };
const form = (fields: Record<string, string>): FormData => {
  const made = new FormData();
  for (const [name, value] of Object.entries(fields)) made.set(name, value);
  return made;
};

describe("the dashboard's make-believe data", () => {
  it("adds up: the plans make the month's revenue, and the table holds the same customers", async () => {
    const [seen, { rows, total }] = await Promise.all([data.getOverview(6), data.getCustomers(ask)]);
    assert.equal(seen.months.length, 6);
    assert.equal(
      seen.plans.reduce((sum, plan) => sum + plan.value, 0),
      seen.revenue.now,
    );
    assert.equal(
      rows.reduce((sum, row) => sum + row.monthly, 0),
      seen.revenue.now,
    );
    assert.equal(rows.length, total);
    assert.equal(new Set(rows.map((row) => row.email)).size, total, "everyone has an address of their own");
    assert.ok(seen.joined.now > 0);
  });

  it("searches, filters and orders", async () => {
    const { rows } = await data.getCustomers({
      ...ask,
      search: "dental",
      filters: { plan: { kind: "choice", values: ["clinic"] } },
      sort: { column: "name", direction: "desc" },
    });
    assert.ok(rows.length > 1 && rows.every((row) => /Dental/.test(row.name) && row.plan === "clinic"));
    assert.deepEqual(
      rows.map((row) => row.name),
      rows
        .map((row) => row.name)
        .sort()
        .reverse(),
    );
  });

  it("says which field is wrong, and changes nothing", async () => {
    const [taken] = (await data.getCustomers(ask)).rows;
    assert.deepEqual(Object.keys((await data.addCustomer(form({ name: "A", email: taken.email }))) ?? {}), ["email"]);
    assert.deepEqual(Object.keys((await data.invite(form({ email: data.company.email }))) ?? {}), ["email"]);
    const old = await data.getCustomers(ask);
    await assert.rejects(data.changeCustomer("nobody", { plan: "solo" }));
    data.pretend.down = true;
    await assert.rejects(data.changeCustomer(taken.id, { plan: "solo" }));
    data.pretend.down = false;
    assert.deepEqual(await data.getCustomers(ask), old);
  });

  it("stops when nobody waits any more", async () => {
    const stop = new AbortController();
    const asked = data.getOverview(6, stop.signal);
    stop.abort();
    await assert.rejects(asked, { name: "AbortError" });
  });
});
