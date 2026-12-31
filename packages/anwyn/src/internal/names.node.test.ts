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

test("the usual greys, reds and text sizes can be set once for every piece", () => {
  // Written bare, a piece would keep them in an app that has set --anwyn-color and the others.
  const usual = "#171717|#ededed|#666666|#a1a1a1|#a8452f|#e08a72|#ffffff";
  const bare = new RegExp(`--anwyn-[a-z0-9-]+-(?:color|quiet|error|danger|paper|raised): (?:${usual});`, "g");
  // A QR code stays dark on light whatever the brand, or cameras can't read it.
  assert.deepEqual(
    found(/\.css$/, bare).filter((line) => !line.startsWith("qr")),
    [],
  );
  assert.deepEqual(found(/\.css$/, /font-size: [\d.]+rem;/g), []);
});

test("a list without its bullets still says it is one", () => {
  // VoiceOver in Safari takes `list-style: none` to mean it's only there for the looks. Unseen lists keep their bullets.
  assert.deepEqual(found(/(?<!\.test)\.tsx$/, /<(?:ul|ol)\b(?!\s+style=\{srOnly\})(?:(?!role=)[^>])*>/g), []);
});
