import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Progress, Steps } from "./index";

it("Progress and Steps are right on the server", () => {
  const ui = (
    <>
      <Progress label="Sending" value={40} note="5 of 12" />
      <Steps steps={[{ id: "a", label: "Dates" }]} current={0} />
    </>
  );
  const html = renderToString(ui);
  assert.equal(renderToString(ui), html);
  assert.match(html, /aria-valuenow="40"/);
  assert.match(html, /--anwyn-progress-to:40%/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /aria-current="step"/);
  assert.match(html, />Dates</);
});
