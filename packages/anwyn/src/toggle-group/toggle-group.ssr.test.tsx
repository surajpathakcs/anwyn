import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Toggle, ToggleGroup } from "./index";

const options = ["Day", "Week"].map((label) => ({ value: label, label }));

it("ToggleGroup on the server is radios, with the chosen one ticked", () => {
  const draw = (): string =>
    renderToString(<ToggleGroup label="Show" name="show" options={options} defaultValue="Week" />);
  const html = draw();
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(
    html,
    /<span id="(\S+)" class="anwyn-toggle-title">Show<\/span>.*role="radiogroup" aria-labelledby="\1"/,
  );
  assert.match(html, /<input[^>]*checked=""[^>]*value="Week"|<input[^>]*value="Week"[^>]*checked=""/);
  assert.equal(draw(), html);
});

it("with many it is buttons, and one of them is reached by Tab", () => {
  const html = renderToString(<ToggleGroup multiple label="Show" options={options} defaultValue={["Week"]} />);
  assert.equal(html.match(/tabindex="0"/gi)?.length, 1);
  assert.match(html, /aria-pressed="true"[^>]*><span>Week/);
  assert.match(renderToString(<ToggleGroup label="None" options={[]} />), /anwyn-toggles/);
  assert.match(renderToString(<Toggle defaultPressed>Quiet</Toggle>), /aria-pressed="true"/);
});
