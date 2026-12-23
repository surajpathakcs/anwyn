import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Dialog } from "./index";

const nothing = (): void => undefined;

it("Dialog on the server is nothing while closed, and a closed, named dialog when it's to open", () => {
  assert.equal(renderToString(<Dialog open={false} onClose={nothing} title="Leave?" />), "");
  const html = renderToString(<Dialog open onClose={nothing} title="Leave?" text="It's saved." />);
  assert.match(html, /^<dialog [^>]*data-anwyn-theme="auto"/);
  assert.ok(!/<dialog[^>]* open/.test(html));
  const [, id] = /aria-labelledby="([^"]+)"/.exec(html) ?? [];
  assert.ok(html.includes(`<h2 id="${id}">Leave?</h2>`));
});
