import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { LitText } from "./index";

const words = (html: string): string[] =>
  [...html.matchAll(/class="anwyn-lit-w" style="--anwyn-lit-i:(\d+)">([^<]*)</g)].map((m) => `${m[1]}:${m[2]}`);

describe("LitText on the server", () => {
  it("wraps each word and keeps the spaces", () => {
    const html = renderToString(<LitText>The difference between</LitText>);
    assert.deepEqual(words(html), ["0:The", "1:difference", "2:between"]);
    assert.ok(html.includes("--anwyn-lit-n:3"));
    assert.ok(html.startsWith("<p"));
    assert.ok(renderToString(<LitText as="h2">x</LitText>).startsWith("<h2"));
    assert.ok(html.includes("</span> <span"));
  });
  it("keeps elements and line breaks", () => {
    const html = renderToString(
      <LitText>
        <>
          Hello{" "}
          <a href="/x">
            big <em>world</em>
          </a>
          <br />
          again
        </>
      </LitText>,
    );
    assert.deepEqual(words(html), ["0:Hello", "1:big", "2:world", "3:again"]);
    assert.ok(html.includes('<a href="/x">'));
    assert.ok(html.includes("<em>"));
    assert.ok(html.includes("<br/>"));
  });
  it("lights a component as one word", () => {
    function Icon() {
      return <svg />;
    }
    const html = renderToString(
      <LitText>
        a <Icon />
      </LitText>,
    );
    assert.ok(html.includes('--anwyn-lit-i:1"><svg'));
  });
  it("is deterministic, idle and free of aria", () => {
    const el = (
      <LitText>
        Hello <strong>there</strong> friend
      </LitText>
    );
    const a = renderToString(el);
    assert.equal(a, renderToString(el));
    assert.ok(a.includes('data-anwyn-state="idle"'));
    assert.ok(a.includes('data-anwyn-theme="auto"'));
    assert.ok(!/aria-|role=/.test(a));
    assert.equal(a.replace(/<[^>]*>/g, ""), "Hello there friend");
  });
});
