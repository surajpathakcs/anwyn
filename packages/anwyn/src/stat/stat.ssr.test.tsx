import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Stat, StatGroup } from "./index";

it("Stat on the server has its figure, its story and its line", () => {
  const html = renderToString(
    <StatGroup>
      <Stat label="Nights" value={1280} was={1100} better="up" line={[1, 2, 3]} />
    </StatGroup>,
  );
  assert.match(html, /class="anwyn-stat-face" aria-hidden="true">1,280</);
  assert.match(html, /Up 16\.4%/);
  assert.match(html, /1,100/);
  assert.match(html, /data-anwyn-tone="good" data-anwyn-line=""/);
});
