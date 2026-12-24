import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Sidebar } from "./index";

const groups = [
  {
    title: "Desk",
    items: [
      { id: "today", label: "Today", href: "/today", current: true },
      { id: "book", label: "Bookings", items: [{ id: "in", label: "Arrivals", href: "/in" }] },
    ],
  },
];

it("Sidebar on the server has the column, its links and the button, the same every time", () => {
  const one = renderToString(<Sidebar groups={groups} />);
  assert.equal(one, renderToString(<Sidebar groups={groups} />));
  assert.match(one, /data-anwyn-theme="auto"/);
  assert.match(one, /aria-label="Main"/);
  assert.match(one, /href="\/today"[^>]*aria-current="page"/);
  assert.match(one, /href="\/in"/);
  assert.match(one, /aria-label="Open menu"/);
  assert.doesNotMatch(one, /<dialog|<script/);
});

it("folds a remembered sidebar with a script, safely quoted", () => {
  const html = renderToString(<Sidebar groups={[]} remember={'a</script>"'} />);
  assert.match(html, /<script>try\{var v=localStorage/);
  assert.equal(html.match(/<\/script>/g)?.length, 1);
});
