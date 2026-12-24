import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Pagination } from "./index";

it("Pagination on the server has its links, and says where it is", () => {
  const draw = (): string => renderToString(<Pagination pages={40} defaultPage={7} hrefFor={(n) => `?page=${n}`} />);
  const html = draw();
  assert.match(html, /<nav[^>]*aria-label="Pagination"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  for (const page of [1, 6, 7, 8, 40]) assert.ok(html.includes(`href="?page=${page}"`));
  assert.match(html, /aria-current="page"[^>]*href="\?page=7"/);
  assert.equal(html, draw());
});

it("holds a page that doesn't exist to one that does", () => {
  assert.match(renderToString(<Pagination pages={3} page={99} />), /aria-label="Page 3"[^>]*aria-current="page"/);
  assert.match(renderToString(<Pagination pages={0} />), /aria-label="Page 1"[^>]*aria-current="page"/);
});
