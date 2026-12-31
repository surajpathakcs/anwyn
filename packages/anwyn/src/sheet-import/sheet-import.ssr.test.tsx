import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { SheetImport } from "./sheet-import";

it("SheetImport is drawn on the server, ready for a file", () => {
  const html = renderToString(<SheetImport label="Import guests" columns={[]} onImport={() => Promise.resolve()} />);
  assert.match(html, /type="file"/);
  assert.match(html, /Choose a file/);
});
