import assert from "node:assert/strict";
import { test } from "node:test";
import { fitRow, widthOf, type Row } from "./fit";

const FACE = 40;
const LAP = 8.8;
const width = ({ faces, more, tight }: Row & { tight: number }): number =>
  faces === 0 ? FACE : widthOf({ faces, more: false }, FACE, tight) + (more ? FACE - LAP : 0);

test("a row with the room it wants is left alone", () => {
  const row = { faces: 4, more: true };
  const fit = fitRow(row, widthOf(row, FACE, LAP), FACE, LAP);
  assert.deepEqual([fit.faces, fit.more, fit.tight.toFixed(6)], [4, true, LAP.toFixed(6)]);
  assert.deepEqual(fitRow({ faces: 1, more: false }, 40, FACE, LAP), { faces: 1, more: false, tight: LAP });
});

test("it gets tighter first, and only then shows fewer", () => {
  const twelve = fitRow({ faces: 12, more: false }, 350, FACE, LAP);
  assert.equal(twelve.faces, 12);
  assert.ok(twelve.tight > LAP);
  const forty = fitRow({ faces: 40, more: false }, 350, FACE, LAP);
  assert.ok(forty.faces > 11 && forty.faces < 39);
  assert.ok(forty.more);
});

test("it's never wider than its room, down to a single cell, and never says +1", () => {
  for (const row of [
    { faces: 40, more: false },
    { faces: 4, more: true },
    { faces: 5, more: false },
    { faces: 2, more: false },
  ])
    for (let room = FACE; room < 500; room += 7) {
      const fit = fitRow(row, room, FACE, LAP);
      assert.ok(width(fit) <= room + 0.5, `${row.faces} in ${room}`);
      assert.ok(fit.tight <= FACE * 0.5);
      if (!row.more && fit.more) assert.ok(row.faces - fit.faces > 1);
    }
});
