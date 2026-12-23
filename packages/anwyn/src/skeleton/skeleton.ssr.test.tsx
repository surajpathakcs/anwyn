import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Skeleton } from "./index";

it("Skeleton on the server is marked as loading, out of reach, and says so", () => {
  const html = renderToString(
    <Skeleton loading label="Loading guest">
      <p>Example</p>
    </Skeleton>,
  );
  assert.match(html, /data-anwyn-theme="auto" data-anwyn-loading=""/);
  assert.match(html, /aria-busy="true" inert="" aria-hidden="true"><p>Example/);
  assert.match(html, /role="status"[^>]*>Loading guest</);
  assert.doesNotMatch(renderToString(<Skeleton loading={false}>Here</Skeleton>), /inert|data-anwyn-loading|Loading/);
});
