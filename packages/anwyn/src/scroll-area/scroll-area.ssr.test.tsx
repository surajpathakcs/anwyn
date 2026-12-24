import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { ScrollArea } from "./index";

it("ScrollArea on the server has its content, and claims nothing it can't know", () => {
  const draw = (): string => renderToString(<ScrollArea label="Guests">Ailsa Munro</ScrollArea>);
  const html = draw();
  assert.match(html, /Ailsa Munro/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.doesNotMatch(html, /tabindex|role="region"/i);
  assert.equal(draw(), html);
  assert.doesNotMatch(renderToString(<ScrollArea bars="hidden" />), /anwyn-scroll-rail/);
});
