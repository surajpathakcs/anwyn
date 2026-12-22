import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { PageTransition } from "./index";

it("PageTransition on the server is only its children", () => {
  const html = renderToString(
    <PageTransition path="/" navigate={() => undefined} kind="cover">
      <main>Hi</main>
    </PageTransition>,
  );
  assert.equal(html, '<div class="anwyn-page"><main>Hi</main></div>');
});
