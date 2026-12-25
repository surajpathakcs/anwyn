// An app that takes what it's told at once, later, in any order or not at all. The text here is only a string.
import assert from "node:assert/strict";
import { beforeEach, describe, it, mock } from "node:test";
import { appOf } from "./app";

const SILENCE = 1100;

/** An editor and an app. `hear` is what the app does with what it's told; `set` gives a value, as a render does. */
function pair(hear: (html: string, set: (value: string) => void) => void) {
  let text = "";
  let value = "";
  const told: string[] = [];
  const app = appOf<string>({
    name: () => text,
    isOurs: (html) => html === text,
    isBusy: () => false,
    save: () => text,
    load: (was) => {
      text = was;
    },
    read: (html) => {
      text = html;
    },
    say: () => {
      told.push(text);
      hear(text, set);
    },
  });
  let isTelling = false;
  const set = (html: string): void => {
    value = html;
    // What's set while it's told is drawn together with our own change.
    if (!isTelling) app.give(value);
  };
  app.give(value);
  return {
    /** "<" takes the last letter away. */
    type: (letter: string) => {
      app.keep();
      text = letter === "<" ? text.slice(0, -1) : text + letter;
      isTelling = true;
      app.tell();
      isTelling = false;
      app.give(value);
    },
    set,
    told,
    text: () => text,
    value: () => value,
  };
}

describe("an app that keeps the text", () => {
  beforeEach(() => {
    mock.timers.reset();
    mock.timers.enable({ apis: ["setTimeout"] });
  });

  it("takes it at once, and may refuse at once", () => {
    const { type, text, value } = pair((html, set) => {
      if (!html.includes("x")) set(html);
    });
    for (const letter of "axb") type(letter);
    assert.deepEqual([text(), value()], ["ab", "ab"]);
  });

  it("takes it later, and no letter is lost or moved, whatever the order", () => {
    let state = 3;
    const roll = (sides: number): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return Math.floor((state / 2 ** 32) * sides);
    };
    for (let run = 0; run < 200; run++) {
      const { type, text, value } = pair((html, set) => {
        setTimeout(() => set(html), roll(400));
      });
      let typed = "";
      for (let i = 0; i < 20; i++) {
        // The same text comes by more than once.
        const letter = typed ? "aaab<<<"[roll(7)] : "a";
        type(letter);
        typed = letter === "<" ? typed.slice(0, -1) : typed + letter;
        assert.equal(text(), typed);
        mock.timers.tick(roll(120));
        assert.equal(text(), typed);
      }
      for (let i = 0; i < 8; i++) mock.timers.tick(SILENCE);
      assert.deepEqual([text(), value()], [typed, typed]);
    }
  });

  it("one that never answers has refused, and may still think better of it", () => {
    const { type, set, text } = pair(() => undefined);
    type("a");
    assert.equal(text(), "a");
    for (let i = 0; i < 4; i++) mock.timers.tick(SILENCE / 4);
    assert.equal(text(), "");
    set("a");
    assert.equal(text(), "a");
  });

  it("one that sets what we once told it, of its own accord, means it", () => {
    const { type, set, text } = pair((html, take) => take(html));
    type("a");
    type("b");
    set("a");
    assert.equal(text(), "a");
    set("");
    assert.equal(text(), "");
  });
});
