import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { ContextMenu, Menu } from "./index";

const items = [{ id: "r", label: "Rename" }];

describe("Menu on the server", () => {
  it("renders the trigger and the area closed", () => {
    const html = renderToString(
      <>
        <Menu label="Photo" items={items} trigger={<button type="button">More</button>} />
        <ContextMenu label="Photos" items={items}>
          area
        </ContextMenu>
      </>,
    );
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, /anwyn-menu-area/);
  });
});
