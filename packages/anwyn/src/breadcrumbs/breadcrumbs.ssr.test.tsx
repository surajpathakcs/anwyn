import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Breadcrumbs } from "./index";

const items = [
  { label: "Home", href: "/" },
  { label: "Rooms", href: "/rooms" },
  { label: "The </script> loft", href: "/rooms/loft" },
];

it("Breadcrumbs on the server has every crumb, and the page you're on", () => {
  const html = renderToString(<Breadcrumbs items={items} />);
  assert.match(html, /<nav[^>]*aria-label="Breadcrumbs"[^>]*data-anwyn-theme="auto"/);
  assert.equal(html.match(/data-anwyn-crumb=/g)?.length, 3);
  assert.match(html, /aria-current="page"[^>]*href="\/rooms\/loft"|href="\/rooms\/loft"[^>]*aria-current="page"/);
  assert.equal(html, renderToString(<Breadcrumbs items={items} />));
  assert.ok(!html.includes("ld+json"));
});

it("writes the path for search engines, and no label closes it early", () => {
  const html = renderToString(<Breadcrumbs items={items} structured base="https://ashgrove.example" />);
  assert.equal(html.match(/<\/script>/g)?.length, 1);
  assert.match(html, /https:\/\/ashgrove\.example\/rooms\/loft/);
});

it("stands for nothing, and for one", () => {
  assert.match(renderToString(<Breadcrumbs items={[]} />), /<ol[^>]*><\/ol>/);
  const one = renderToString(<Breadcrumbs items={[{ label: "Home" }]} />);
  assert.match(one, /aria-current="page"/);
  assert.ok(!one.includes("anwyn-crumbs-between"));
});
