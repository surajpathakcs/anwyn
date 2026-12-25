import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Loader } from "./index";

it("Loader on the server keeps its room and says nothing yet", () => {
  const html = renderToString(<Loader late={[{ after: 4000, text: "Still working" }]} />);
  assert.match(html, /--anwyn-loader-after:300ms/);
  assert.match(html, /role="status" class="anwyn-loader-says"><\/span>/);
  assert.doesNotMatch(html, /Loading|Still/);
  assert.match(renderToString(<Loader after={0} />), />Loading</);
});
