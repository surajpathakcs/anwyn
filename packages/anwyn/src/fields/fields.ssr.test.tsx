import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { NumberField, TextArea } from "./index";

it("TextArea on the server has its label, its lines and a placeholder for the label to rest on", () => {
  const html = renderToString(<TextArea label="Note" minRows={4} />);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /placeholder=" "/);
  assert.match(html, /rows="4"/);
  assert.match(html, /<label for="[^"]+">Note</);
});

it("NumberField on the server shows the number and carries it under its name", () => {
  const html = renderToString(<NumberField label="Guests" name="guests" defaultValue={2} min={1} max={6} />);
  assert.match(html, /role="spinbutton"/);
  assert.match(html, /inputMode="decimal"/i);
  assert.match(html, /<select name="guests"[^>]*><option value="2" selected=""/);
  assert.match(html, /aria-label="More"/);
});
