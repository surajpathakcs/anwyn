import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const src = join(import.meta.dirname, "..");
const files = readdirSync(src, { recursive: true, encoding: "utf8" });
const found = (which: RegExp, wrong: RegExp): string[] =>
  files
    .filter((file) => which.test(file))
    .flatMap((file) =>
      [...readFileSync(join(src, file), "utf8").matchAll(wrong)].map((m) => `${file}: ${m[0].trim()}`),
    );

// People type these, and code is written in American English nearly everywhere.
test("props and style variables are spelled the way people guess them", () => {
  const props = /^\s+(?:readonly )?(?:\w*[Cc]olours?|centre|favourites|grey)\??:/gm;
  assert.deepEqual(found(/[\\/]types\.ts$/, props), []);
  assert.deepEqual(found(/\.css$/, /--anwyn-[a-z0-9-]*(?:colour|centre|grey)[a-z0-9-]*/g), []);
});

test("what one piece calls a thing, the others do too", () => {
  const old = /^\s+(?:onValueCommitted|many|folded|hourCycle|hrefFor|onStepSelect)\??:/gm;
  assert.deepEqual(found(/[\\/]types\.ts$/, old), []);
});
