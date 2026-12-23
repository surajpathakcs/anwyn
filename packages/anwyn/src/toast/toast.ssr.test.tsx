import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { toast, Toaster } from "./index";

it("Toaster on the server is empty and hidden, whatever has been said", () => {
  toast("From another request");
  const html = renderToString(<Toaster />);
  assert.match(html, /<section[^>]* hidden=""/);
  assert.ok(!html.includes("another request"));
  toast.close();
});
