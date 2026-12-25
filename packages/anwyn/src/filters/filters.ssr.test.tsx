import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Filters } from "./index";

describe("Filters on the server", () => {
  it("renders its sentences, the same each time", () => {
    const page = (
      <Filters
        search
        className="mine"
        fields={[{ id: "price", label: "Price", kind: "number", unit: "£" }]}
        defaultValue={[{ id: "a", field: "price", is: "least", value: 80 }]}
      />
    );
    const html = renderToString(page);
    assert.match(html, /class="anwyn-filters mine" data-anwyn-theme="auto"/);
    assert.match(html, /aria-label="Price is at least £80"/);
    assert.equal(html, renderToString(page));
    assert.match(renderToString(<Filters fields={[]} />), /Add filter/);
  });
});
