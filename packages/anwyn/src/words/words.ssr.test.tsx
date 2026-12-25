import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Words } from "./index";

const plain = (html: string): string => html.replace(/<!-- -->/g, "").replace(/<[^>]*>/g, "|");

describe("Words on the server", () => {
  it("shows the first word, and says all of them once", () => {
    const html = renderToString(<Words effect="ink">{["writers", "walkers"]}</Words>);
    assert.ok(html.startsWith("<span"));
    assert.equal(html.match(/walkers/g)?.length, 1);
    assert.ok(html.includes('aria-hidden="true"><span class="anwyn-words-now">writers<'));
    assert.ok(plain(html).includes("writers, walkers"));
  });
  it("has a board as long as the longest word", () => {
    const html = renderToString(<Words as="h2">{["two", "the dog"]}</Words>);
    assert.ok(html.startsWith("<h2"));
    assert.equal(html.match(/anwyn-words-cell/g)?.length, 7);
  });
  it("takes a label, and nothing at all", () => {
    assert.ok(renderToString(<Words label="everyone">a</Words>).includes(">everyone<"));
    assert.ok(renderToString(<Words>{[]}</Words>).includes("anwyn-words"));
  });
});
