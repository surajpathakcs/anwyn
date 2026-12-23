import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Navbar } from "./index";

it("Navbar on the server has both forms, with everything closed", () => {
  const html = renderToString(
    <Navbar
      brand="Ashgrove"
      labels={{ open: "Open menu", close: "Close menu" }}
      items={[
        { id: "a", label: "Rooms", panel: "Prices" },
        { id: "b", label: "Journal", href: "/journal" },
      ]}
    />,
  );
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.equal(html.match(/href="\/journal"/g)?.length, 2);
  assert.match(html, /inert=""[^>]*>Prices</);
  assert.match(html, /aria-label="Open menu" aria-expanded="false"/);
});
