import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Bento, BentoCard } from "./index";

it("Bento on the server is a list of headed cards; only those with more to read are buttons", () => {
  const html = renderToString(
    <Bento>
      <BentoCard title="Skye" text="Scotland" size="large" detail="More" />
      <BentoCard title="Wind" />
    </Bento>,
  );
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.equal(html.match(/<li /g)?.length, 2);
  assert.match(html, /<button[^>]*>Skye<\/button>/);
  assert.match(html, /<h3[^>]*>Wind<\/h3>/);
  assert.ok(!html.includes("More"));
});
