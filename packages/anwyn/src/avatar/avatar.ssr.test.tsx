import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Avatar, AvatarGroup } from "./index";

it("Avatar on the server has the initials, the photo and one name", () => {
  const html = renderToString(<Avatar name="Ada Lovelace" src="/ada.jpg" status="away" />);
  assert.match(html, /role="img" aria-label="Ada Lovelace, away"/);
  assert.match(html, />AL<\/span>/);
  assert.match(html, /src="\/ada\.jpg" alt=""/);
  assert.equal(html.split("Ada Lovelace").length, 2);
});

it("AvatarGroup on the server has its faces and how many more", () => {
  const html = renderToString(
    <AvatarGroup label="Staff" max={2} total={1250}>
      {["Ada", "Bea", "Cy"].map((name) => (
        <Avatar key={name} name={name} />
      ))}
    </AvatarGroup>,
  );
  assert.match(html, /role="group" aria-label="Staff"/);
  assert.match(html, /aria-label="1248 more"/);
  assert.match(html, />\+1\.2k</);
  assert.doesNotMatch(html, /Cy|<button/);
});
