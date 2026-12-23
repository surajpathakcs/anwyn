import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Compare } from "./index";

it("Compare on the server holds both sides, cut where it starts", () => {
  const view = (
    <Compare
      defaultValue={30}
      before={{ src: "/a.jpg", alt: "The house in 1968" }}
      after={<p>Today</p>}
      beforeLabel="1968"
    />
  );
  const html = renderToString(view);
  assert.match(html, /alt="The house in 1968"/);
  assert.match(html, /<p>Today<\/p>/);
  assert.match(html, /--anwyn-compare-at:30/);
  assert.match(html, /aria-valuetext="30% before"/);
  assert.equal(renderToString(view), html);
});
