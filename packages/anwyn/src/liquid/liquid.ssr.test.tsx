import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Liquid } from "./index";

it("Liquid on the server is a real heading, with what lies over it", () => {
  const html = renderToString(
    <Liquid text={"still\nwater"} as="h2">
      <a href="/in">Come in</a>
    </Liquid>,
  );
  assert.match(html, /<h2 [^>]*>.*still.*water.*<\/h2>/);
  assert.match(html, /<a href="\/in">/);
  assert.ok(!html.includes("data-liquid"));
});
