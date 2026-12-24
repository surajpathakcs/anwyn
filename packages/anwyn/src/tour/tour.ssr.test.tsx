import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Tour } from "./index";

const change = (): undefined => undefined;

it("Tour on the server is nothing while closed, and a shut dialog with its first words when open", () => {
  const steps = [{ target: "#a", title: "The desk", children: "Start here." }];
  assert.equal(renderToString(<Tour steps={steps} open={false} onOpenChange={change} />), "");
  assert.equal(renderToString(<Tour steps={[]} open onOpenChange={change} />), "");
  const html = renderToString(<Tour steps={steps} open onOpenChange={change} />);
  assert.match(html, /<dialog class="anwyn-tour" data-anwyn-theme="auto" data-anwyn-state="waiting"/);
  assert.match(html, /The desk<\/h2>/);
  assert.match(html, /1 of 1/);
  assert.doesNotMatch(html, /<dialog[^>]* open/);
});
