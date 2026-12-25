import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Editor } from "./index";

it("on the server it's the text as it will be, through the same sieve", () => {
  const field = (
    <Editor
      label="Letter"
      name="letter"
      defaultValue={`<h1 onclick="x()">Hi</h1><p>a <b>b</b><script>alert(1)</script></p><p></p><ul><li>c</li></ul><a href="javascript:x()">d</a>`}
    />
  );
  const html = renderToString(field);
  assert.ok(html.includes("><h2>Hi</h2><p>a <strong>b</strong></p><p><br></p><ul><li>c</li></ul><p>d</p></div>"), html);
  assert.doesNotMatch(html, /alert|javascript|onclick/);
  assert.match(html, /<option [^>]*value="&lt;h2&gt;Hi&lt;\/h2&gt;&lt;p&gt;a &lt;strong&gt;b/);
  assert.match(html, /role="textbox"/);
  assert.match(html, /role="toolbar"/);
  assert.equal(html, renderToString(field));
});

it("empty it shows its placeholder, and without a name it sends nothing", () => {
  const html = renderToString(<Editor label="Letter" placeholder="Dear guest" tools="none" />);
  assert.match(html, /data-anwyn-placeholder="Dear guest"/);
  assert.match(html, /<p><br><\/p>/);
  assert.doesNotMatch(html, /<select|toolbar/);
});
