import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mulberry32 } from "../internal/math";
import { boardOf, flapsOn, rowsOf } from "./board";
import { fall } from "./effects/flip";
import { spin } from "./effects/scramble";
import { middle, outline, strokesOf } from "./effects/stroke";
import { isPicture, partsOf, wayRound } from "./letters";
import { neighbour, typingOf } from "./typing";

describe("the letters of a word", () => {
  it("are cut where a reader would, and not in a script that joins them", () => {
    assert.deepEqual(partsOf("né👩‍🚀"), ["n", "é", "👩‍🚀"]);
    assert.deepEqual(partsOf("بيت البحر"), ["بيت", " ", "البحر"]);
    assert.deepEqual(partsOf(""), []);
  });
  it("go round a drum one way, from the old one to the new one", () => {
    assert.deepEqual(wayRound("a", "d", 9), ["a", "b", "c", "d"]);
    assert.deepEqual(wayRound("a", "z", 3), ["a", "w", "x", "y", "z"]);
    assert.deepEqual(wayRound("a", "b", 9), ["a", "b"]);
    assert.deepEqual(wayRound("s", " ", 2), ["s", "y", "z", " "]);
    assert.deepEqual(wayRound("3", "5", 9), ["3", "4", "5"]);
    assert.equal(
      wayRound("W", "T", 5).every((l) => l === l.toUpperCase()),
      true,
    );
    // What isn't on the drum is simply next.
    assert.deepEqual(wayRound("a", "é", 5), ["a", "é"]);
    // And from what is on none, there is nothing to go past.
    assert.deepEqual(wayRound("ש", " ", 5), ["ש", " "]);
    for (const [a, b] of ["zc", "aa", " q", "é!"]) {
      const way = wayRound(a, b, 5);
      assert.equal(way[0], a);
      assert.equal(way.at(-1), b);
      assert.ok(way.length <= 7);
    }
  });
});

describe("a board", () => {
  it("is as long as its longest word, in one row if there's room", () => {
    assert.deepEqual(rowsOf("the  dog"), [["t", "h", "e", " ", "d", "o", "g"]]);
    const board = boardOf(["two", "the dog"]);
    assert.deepEqual([board.columns, board.rows], [7, 1]);
    assert.equal(flapsOn(board, "two").join(""), "two    ");
    assert.deepEqual(flapsOn(boardOf(["", " "]), ""), []);
  });
  it("takes words that don't fit to the next row, whole", () => {
    const board = boardOf(["travelling writers", "the dog"], 11);
    assert.deepEqual([board.columns, board.rows], [10, 2]);
    assert.equal(flapsOn(board, "travelling writers").join(""), "travellingwriters   ");
    assert.equal(flapsOn(board, "the dog").join(""), "the dog".padEnd(20));
    // One word longer than the row is not cut.
    assert.equal(boardOf(["travelling"], 4).columns, 10);
  });
  it("has one flap for each word of a joined script, all as wide as the longest", () => {
    const board = boardOf(["مرحبا", "صباح الخير"]);
    assert.deepEqual(flapsOn(board, "صباح الخير"), ["صباح", "الخير"]);
    assert.deepEqual(flapsOn(board, "مرحبا"), ["مرحبا", " "]);
    assert.equal(board.longest, "مرحبا");
  });
  it("knows a picture from a letter", () => {
    assert.ok(isPicture("🐕 dog") && isPicture("🇳🇴"));
    assert.equal(isPicture("dog 7"), false);
  });
});

describe("a flap", () => {
  it("falls faster and faster, never back past level, and ends lying down", () => {
    assert.equal(fall(0, true), 0);
    assert.ok(fall(0.12, true) < 90);
    assert.equal(Math.round(fall(0.2399, true)), 180);
    assert.ok(fall(0.29, true) < 170);
    assert.equal(fall(5, true), 180);
    assert.equal(fall(1, false), 180);
  });
});

describe("a wheel", () => {
  it("starts and ends in a notch, and only goes a little too far", () => {
    assert.equal(spin(0), 0);
    assert.equal(spin(1), 1);
    const all = Array.from({ length: 101 }, (_, i) => spin(i / 100));
    assert.ok(Math.max(...all) < 1.03);
    assert.ok(all.every((v) => v >= 0));
  });
});

describe("someone typing", () => {
  it("always ends with the word, in order of time, and is the same for the same seed", () => {
    let slips = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { keys, length, select } = typingOf("writers", "walkers", mulberry32(seed));
      assert.equal(keys.at(-1)?.text, "walkers");
      assert.ok(keys.every((key, i) => i === 0 || key.at > keys[i - 1].at));
      assert.ok(keys[0].at > select[1]);
      assert.ok(length > (keys.at(-1)?.at ?? 0));
      if (keys.length > 7) slips++;
    }
    assert.ok(slips > 30 && slips < 110, String(slips));
    assert.deepEqual(typingOf("a", "guests", mulberry32(4)), typingOf("a", "guests", mulberry32(4)));
    assert.deepEqual(
      typingOf("a", "", mulberry32(4)).keys.map((k) => k.text),
      [""],
    );
  });
  it("slips onto the key next door", () => {
    assert.equal(
      neighbour("q", () => 0),
      "w",
    );
    assert.equal(
      neighbour("S", () => 0),
      "A",
    );
    assert.equal(
      neighbour("é", () => 0),
      null,
    );
  });
});

describe("a marker's strokes", () => {
  it("cover the word, and are finite at any size", () => {
    for (const mark of ["under", "around", "over"] as const) {
      for (const w of [0, 12, 900]) {
        const strokes = strokesOf(mark, { w, h: 40, base: 30, em: 32 }, mulberry32(3));
        const xs = strokes.flatMap((s) => s.dots.map((d) => d.x));
        assert.ok(Math.min(...xs) <= 0 && Math.max(...xs) >= w);
        assert.ok(strokes.every((s) => s.dots.every((d) => d.r > 0)));
        assert.ok(!/NaN|Infinity/.test(strokes.map((s) => outline(s, mark === "over") + middle(s)).join()));
      }
    }
  });
});
