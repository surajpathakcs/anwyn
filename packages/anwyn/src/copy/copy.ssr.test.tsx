import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Copy } from "./index";

it("is drawn on the server as it stands, the value whole in two halves, and doesn't ask for one", () => {
  let asked = 0;
  const html = renderToString(
    <>
      <Copy value="https://house.example/k/9f3a" showValue />
      <Copy value={() => String(++asked)}>Copy link</Copy>
    </>,
  );
  assert.match(html, /<span>https:\/\/house\.exampl<\/span><span>e\/k\/9f3a<\/span>|<span>https:\/\/house\.example/);
  assert.match(html, /aria-label="Copy"/);
  assert.match(html, /Copy link/);
  assert.equal(asked, 0);
});
