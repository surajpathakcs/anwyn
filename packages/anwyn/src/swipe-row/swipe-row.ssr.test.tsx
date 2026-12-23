import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { SwipeRow } from "./index";

it("SwipeRow on the server is the row, with its actions out of reach", () => {
  const html = renderToString(
    <SwipeRow end={[{ id: "delete", label: "Delete", onSelect: () => undefined }]}>A message</SwipeRow>,
  );
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /A message/);
  assert.match(html, /aria-label="More actions"/);
  assert.match(html, /data-side="end" inert=""/);
});
