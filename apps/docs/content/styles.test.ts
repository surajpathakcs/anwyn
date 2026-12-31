import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { extras } from "./styles";

test("names the same pieces as the library, whose one stylesheet leaves them out", () => {
  const source = readFileSync(new URL("../../../packages/anwyn/scripts/pieces.mjs", import.meta.url), "utf8");
  const list = /export const extras = new Set\(\s*\[([^\]]*)\]/.exec(source)?.[1] ?? "";
  const theirs = [...list.matchAll(/"([^"]+)"/g)].flatMap(([, line]) => line!.split(" "));
  assert.ok(theirs.length > 0);
  assert.deepEqual([...extras].sort(), theirs.sort());
});
