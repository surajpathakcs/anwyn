import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pieces, search } from "./search";
import type { Command } from "./types";

const command = (label: string, more: Partial<Command> = {}): Command => ({
  id: label,
  label,
  onSelect: () => undefined,
  ...more,
});
const labels = (commands: Command[], typed: string): string[] =>
  search(commands, typed).flatMap(({ found }) => found.map((one) => one.command.label));

describe("searching commands", () => {
  it("gives everything in its own order when nothing is typed", () => {
    assert.deepEqual(labels([command("B"), command("A")], " "), ["B", "A"]);
  });
  it("puts the start of the label before the start of a word, initials, and the middle", () => {
    const all = ["Repage", "Pan a gecko", "Go to page", "Page transition"].map((label) => command(label));
    assert.deepEqual(labels(all, "page"), ["Page transition", "Go to page", "Repage"]);
    assert.deepEqual(labels(all, "pag"), ["Page transition", "Go to page", "Pan a gecko", "Repage"]);
  });
  it("forgives missing letters within a word, after everything that fits better", () => {
    const all = ["Bottom", "Button", "But one thing"].map((label) => command(label));
    assert.deepEqual(labels(all, "buton"), ["Button"]);
    assert.deepEqual(labels(all, "btn"), ["Button"]);
    assert.deepEqual(labels(all, "bttm"), ["Bottom"]);
    assert.deepEqual(labels(all, "but"), ["Button", "But one thing"]);
  });
  it("needs every word, in any order, in the label or the keywords", () => {
    const all = [command("Dark mode", { keywords: "theme night" }), command("Light mode", { keywords: "theme day" })];
    assert.deepEqual(labels(all, "mode dark"), ["Dark mode"]);
    assert.deepEqual(labels(all, "theme"), ["Dark mode", "Light mode"]);
    assert.deepEqual(labels(all, "mode xyz"), []);
  });
  it("doesn't mind capitals or accents, and marks the right letters", () => {
    const [{ found }] = search([command("Le Café Élan")], "cafe elan");
    assert.deepEqual(found[0].marks, [
      [3, 7],
      [8, 12],
    ]);
    assert.deepEqual(pieces("Le Café Élan", found[0].marks), [
      { text: "Le ", matched: false },
      { text: "Café", matched: true },
      { text: " ", matched: false },
      { text: "Élan", matched: true },
    ]);
  });
  it("puts the group with the best match first", () => {
    const all = [command("Repond", { group: "A" }), command("Pond", { group: "B" })];
    assert.deepEqual(
      search(all, "pond").map(({ name }) => name),
      ["B", "A"],
    );
  });
});
