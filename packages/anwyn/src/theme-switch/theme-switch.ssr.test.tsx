import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { ThemeSwitch } from "./index";

it("ThemeSwitch on the server is already the right way round", () => {
  const html = renderToString(<ThemeSwitch dark onDarkChange={() => undefined} />);
  assert.match(html, /role="switch"/);
  assert.match(html, /aria-checked="true"/);
});
