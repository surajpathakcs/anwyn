import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Selection } from "./index";

it("Selection on the server has its checkboxes, and its toolbar up only when something is picked", () => {
  const html = (picked: string[]): string =>
    renderToString(
      <Selection
        items={["a", "b"]}
        keyOf={(x) => x}
        nameOf={(x) => `Photo ${x}`}
        label="Photos"
        actions={[]}
        defaultSelected={picked}
      >
        {(x) => x}
      </Selection>,
    );
  assert.match(html([]), /role="toolbar"[^>]*inert=""/);
  assert.match(html(["b"]), /role="toolbar"[^>]*data-anwyn-up=""/);
  assert.match(html(["b"]), /aria-label="Photo b"[^>]*checked=""/);
  assert.match(html(["b"]), />1 selected</);
});
