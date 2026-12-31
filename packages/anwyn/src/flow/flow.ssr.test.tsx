import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Flow } from "./flow";

it("Flow is laid out on the server already", () => {
  const html = renderToString(
    <Flow
      label="A run"
      steps={[
        { id: "a", title: "A" },
        { id: "b", title: "B" },
      ]}
      lines={[{ from: "a", to: "b" }]}
    />,
  );
  assert.match(html, /translate:304px 0px/);
  assert.match(html, /<path d="M208,32C/);
});
