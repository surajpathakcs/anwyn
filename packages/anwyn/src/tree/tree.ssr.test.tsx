import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Tree } from "./index";

it("Tree on the server has its open rows and nothing from closed folders", () => {
  const view = (
    <Tree
      label="Files"
      defaultOpen={["a"]}
      items={[
        { id: "a", name: "rooms", items: [{ id: "b", name: "loft.md" }] },
        { id: "c", name: "photos", items: [{ id: "d", name: "hidden.jpg" }] },
      ]}
    />
  );
  const html = renderToString(view);
  assert.match(html, /role="tree" aria-label="Files"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /loft\.md/);
  assert.doesNotMatch(html, /hidden\.jpg/);
  assert.equal(renderToString(view), html);
});
