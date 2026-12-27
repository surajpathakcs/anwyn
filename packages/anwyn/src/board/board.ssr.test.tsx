import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Board } from "./index";

it("Board on the server has its columns and cards in order", () => {
  const html = renderToString(
    <Board
      label="Jobs"
      columns={[
        { id: "todo", title: "To do", cards: ["Gate", "Gutter"], limit: 1 },
        { id: "done", title: "Done", cards: [] },
      ]}
      onColumnsChange={() => undefined}
      onAdd={() => undefined}
      keyOf={String}
      nameOf={String}
    >
      {(card) => <b>{card}</b>}
    </Board>,
  );
  assert.match(html, /aria-label="Jobs"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.ok(html.indexOf("<b>Gate</b>") < html.indexOf("<b>Gutter</b>"));
  assert.match(html, /data-anwyn-full="true"/);
  assert.match(html, /aria-label="Add to Done"/);
  assert.match(html, /Nothing here/);
});
