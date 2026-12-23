import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Checkbox, RadioCards, Switch } from "./index";

it("on the server they are real inputs, already in their state", () => {
  const html = renderToString(
    <>
      <Switch label="Porch light" defaultChecked />
      <Checkbox label="All" indeterminate />
      <RadioCards
        label="Breakfast"
        defaultValue="b"
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />
    </>,
  );
  assert.match(html, /type="checkbox" role="switch"[^>]*checked=""/);
  assert.match(html, /data-anwyn-mixed=""/);
  assert.match(html, /type="radio"[^>]*value="b"[^>]*checked=""|type="radio"[^>]*checked=""[^>]*value="b"/);
  assert.doesNotMatch(html, /data-anwyn-framed/);
});
