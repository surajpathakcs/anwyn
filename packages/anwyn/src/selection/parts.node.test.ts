import assert from "node:assert/strict";
import { it } from "node:test";
import { partsOf } from "./parts";

it("partsOf names digits from the right", () => {
  const ids = (text: string): string[] => partsOf(text).map((part) => `${part.id}=${part.text}`);
  assert.deepEqual(ids("9 selected"), ["digit-0=9", "words-0= selected"]);
  assert.deepEqual(ids("10 selected"), ["digit-1=1", "digit-0=0", "words-0= selected"]);
  assert.deepEqual(ids("All of them"), ["words-0=All of them"]);
});
