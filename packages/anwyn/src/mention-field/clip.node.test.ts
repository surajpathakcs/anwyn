import assert from "node:assert/strict";
import { it } from "node:test";
import { pack, unpack } from "./clip";
import { read } from "./note";

const TRIGGERS = ["@", "#"];
const note = read("Hi @[Ana](1) in #[Loft](2)", TRIGGERS);

it("gives back the whole names of the part that was copied", () => {
  const data = pack(note, 3, 14) ?? "";
  assert.deepEqual(unpack(data, "@Ana in #Loft".slice(0, 11), TRIGGERS), [
    { trigger: "@", id: "1", name: "Ana", start: 0, end: 4 },
  ]);
  assert.equal(pack(note, 4, 7), null);
});

it("believes only what the text says too", () => {
  const data = pack(note, 0, note.text.length) ?? "";
  assert.equal(unpack(data, note.text, TRIGGERS).length, 2);
  assert.equal(unpack(data, note.text, ["#"]).length, 1);
  assert.equal(unpack(data, "Hi @Bob in #Loft", TRIGGERS).length, 1);
  const ana = { trigger: "@", id: "1", name: "Ana", start: 0, end: 4 };
  assert.equal(unpack(JSON.stringify([ana, ana]), "@Ana", TRIGGERS).length, 1);
  const bad = [null, 7, "x", {}, { ...ana, id: 1 }, { ...ana, start: -1 }, { ...ana, end: 3 }, { ...ana, name: "" }];
  for (const data of ["", "{", "null", "7", JSON.stringify(bad)]) assert.deepEqual(unpack(data, "@Ana", TRIGGERS), []);
});
