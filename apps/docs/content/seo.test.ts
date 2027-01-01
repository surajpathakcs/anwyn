import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { addresses } from "./seo";

test("every page of the docs is in the sitemap, and nothing else", () => {
  const pages = readdirSync("app/(docs)", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `/${name}`);
  const own = addresses.filter((address) => address !== "/" && !address.startsWith("/sections/"));
  assert.deepEqual([...own].sort(), pages.sort());
  assert.equal(new Set(addresses).size, addresses.length);
});
