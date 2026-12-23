import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { CodeInput, Input } from "./index";

it("Input on the server has its label, and a placeholder for the label to rest on", () => {
  const html = renderToString(<Input label="Name" />);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /placeholder=" "/);
  assert.match(html, /<label for="[^"]+">Name</);
});

it("CodeInput on the server is one input with its digits drawn", () => {
  const html = renderToString(<CodeInput label="Code" defaultValue="48" length={4} />);
  assert.equal(html.match(/<input/g)?.length, 1);
  assert.equal(html.match(/class="anwyn-input-cell"/g)?.length, 4);
  assert.match(html, /autoComplete="one-time-code"/i);
});
