import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Dock } from "./index";

it("Dock on the server is a whole list of links", () => {
  const html = renderToString(<Dock label="House" items={[{ id: "a", label: "Map", icon: "m", href: "/map" }]} />);
  assert.match(html, /<nav aria-label="House" class="anwyn-dock" data-anwyn-theme="auto" data-anwyn-side="bottom"/);
  assert.match(html, /<a href="\/map" class="anwyn-dock-hit" aria-label="Map"/);
});
