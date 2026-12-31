import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Markdown } from "./markdown";

describe("markdown on the server", () => {
  it("is all in the page, coloured", () => {
    const html = renderToString(<Markdown text={"## A\n\n| b |\n|--|\n| c |\n\n```sql\nselect 1\n```"} />);
    assert.match(html, /<h4[^>]*>A<\/h4>/);
    assert.match(html, /<td>c<\/td>/);
    assert.match(html, /data-kind="keyword">select\s*</);
  });
});
