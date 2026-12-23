import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Scene, type SceneRoom } from "./index";

const room: SceneRoom = {
  photo: "/room.webp",
  size: [1280, 960],
  screen: [
    [492, 130],
    [1053, 171],
    [995, 591],
    [437, 508],
  ],
  cut: true,
  dim: "/dim.webp",
  brightness: [0.42, 0.62],
};

it("Scene on the server holds the photo, and the page in its place", () => {
  const view = <Scene room={room} shot="/page.webp" alt="The Quirran website" />;
  const html = renderToString(view);
  assert.match(html, /src="\/room.webp"/);
  assert.match(html, /alt="The Quirran website"/);
  assert.match(html, /transform:matrix3d\(/);
  assert.match(html, /aspect-ratio:1280 \/ 960/);
  assert.match(html, /--anwyn-scene-dark:0\.58/);
  assert.match(html, /data-anwyn-state="loading"/);
  assert.equal(renderToString(view), html);
});

it("Scene on the server holds live content, out of reach until it wakes", () => {
  const html = renderToString(
    <Scene room={room} label="The booking app">
      <a href="/book">Book</a>
    </Scene>,
  );
  assert.match(html, /role="group" aria-label="The booking app"/);
  assert.match(html, /inert=""[^>]*><a href="\/book">Book<\/a>/);
});
