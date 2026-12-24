import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Resizable, ResizablePanel } from "./index";

it("Resizable on the server is already the right size", () => {
  const draw = (): string =>
    renderToString(
      <Resizable>
        <ResizablePanel label="Folders" defaultSize={25} min="12rem">
          One
        </ResizablePanel>
        <ResizablePanel label="Letters">Two</ResizablePanel>
        {false}
        <ResizablePanel label="Notes" defaultSize={20} collapsible collapsed>
          Three
        </ResizablePanel>
      </Resizable>,
    );
  const html = draw();
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /--anwyn-resize-min:12rem;[^"]*flex-grow:25"/);
  assert.match(html, /flex-grow:75"/);
  assert.match(html, /flex-grow:0"[^>]*inert=""/);
  assert.equal(html.match(/role="separator"/g)?.length, 2);
  assert.match(html, /aria-valuenow="25"/);
  assert.ok(!/collapsible|defaultSize/i.test(html));
  assert.equal(html, draw());
});
