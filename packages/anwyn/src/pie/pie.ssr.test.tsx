import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Pie } from "./pie";

describe("pie on the server", () => {
  it("is drawn whole, the same every time", () => {
    const draw = (): string =>
      renderToString(
        <Pie
          label="Guests"
          data={[
            { id: "a", name: "A", value: 1 },
            { id: "b", name: "B", value: 3 },
          ]}
        />,
      );
    assert.equal(draw(), draw());
    assert.equal(draw().match(/class="anwyn-pie-slice"/g)?.length, 2);
    assert.ok(!draw().includes("waiting"));
  });
});
