import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Tabs } from "./index";

it("Tabs on the server has every panel, and only the chosen one open", () => {
  const html = renderToString(
    <Tabs
      label="Season"
      defaultValue="b"
      tabs={[
        { id: "a", label: "A", content: "First" },
        { id: "b", label: "B", content: "Second" },
      ]}
    />,
  );
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /inert=""[^>]*>First</);
  assert.match(html, /role="tabpanel"[^>]*tabindex="0">Second</);
});
