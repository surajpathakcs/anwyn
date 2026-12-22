import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Counter } from "./index";

it("Counter on the server says the real number, whatever it starts from", () => {
  const html = renderToString(<Counter value={8849} from={0} />);
  assert.match(html, />8,849<\/span>/);
  assert.match(html, /anwyn-counter-face"[^>]*>0<\/span>/);
  assert.equal(html, renderToString(<Counter value={8849} from={0} />));
});
