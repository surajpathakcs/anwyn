import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Preview, Tooltip } from "./index";

it("Tooltip and Preview on the server are the element, the link, and closed popovers", () => {
  const tree = (
    <p>
      <Tooltip content="Help">
        <button type="button">Ask</button>
      </Tooltip>
      <Preview href="/castle" title="Dunvegan">
        the castle
      </Preview>
    </p>
  );
  const html = renderToString(tree);
  assert.equal(html, renderToString(tree));
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /popover="manual"[^>]*>.*Help/);
  assert.match(html, /href="\/castle"[^>]*>the castle</);
  assert.doesNotMatch(html, /<div/);
});
