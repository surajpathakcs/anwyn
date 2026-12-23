import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Upload } from "./index";

it("Upload on the server is a labelled file input", () => {
  const html = renderToString(<Upload label="Drop photos" accept="image/*" onUpload={() => Promise.resolve()} />);
  assert.match(html, /type="file"/);
  assert.match(html, /accept="image\/\*"/);
  assert.match(html, /Drop photos/);
});
