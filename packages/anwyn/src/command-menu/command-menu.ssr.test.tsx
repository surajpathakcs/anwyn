import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { CommandMenu } from "./index";

it("CommandMenu on the server is nothing until it's open", () => {
  assert.equal(renderToString(<CommandMenu commands={[]} open={false} onOpenChange={() => undefined} />), "");
});
