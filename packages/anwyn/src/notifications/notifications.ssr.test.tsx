import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Bell, Notifications } from "./index";

it("is the list on the server, with dates and clock times", () => {
  const html = renderToString(
    <Notifications items={[{ id: "a", title: "The ferry is late", at: "2026-05-02T18:40:00Z" }]} />,
  );
  assert.match(html, /role="feed"/);
  assert.match(html, /The ferry is late/);
  assert.match(html, /Sat, May 2/);
  assert.match(html, /6:40/);
  assert.match(renderToString(<Notifications items={[]} />), /Nothing new\./);
});

it("a bell says its count", () => {
  const html = renderToString(<Bell count={120} />);
  assert.match(html, /aria-label="Notifications, 120 unread"/);
  assert.match(html, /99\+/);
  assert.doesNotMatch(html, /data-nod|data-way/);
});
