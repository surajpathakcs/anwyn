import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Headline } from "./index";

describe("Headline on the server", () => {
  it("is an h2 with the whole text readable, waiting and not split", () => {
    const html = renderToString(
      <Headline by="letter">
        A house <em>by the sea</em>,<br />
        <a href="/rooms">four rooms</a>.
      </Headline>,
    );
    assert.ok(html.startsWith("<h2"));
    assert.ok(html.includes('data-anwyn-state="waiting"'));
    assert.ok(!html.includes("anwyn-headline-w"));
    assert.equal(html.replace(/<!-- -->/g, "").replace(/<[^>]*>/g, ""), "A house by the sea,four rooms.");
    assert.ok(html.includes('<a href="/rooms">'));
    assert.ok(!html.includes("data-anwyn-live"));
  });
  it("renders as asked, and empty", () => {
    assert.ok(renderToString(<Headline as="h1">x</Headline>).startsWith("<h1"));
    assert.ok(renderToString(<Headline>{null}</Headline>).endsWith("></h2>"));
  });
});
