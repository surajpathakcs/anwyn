import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { confirm, Confirmer } from "./index";

it("draws nothing on the server, and a question asked there is a no", async () => {
  assert.equal(renderToString(<Confirmer />), "");
  assert.equal(await confirm({ title: "Delete the loft?" }), false);
});
