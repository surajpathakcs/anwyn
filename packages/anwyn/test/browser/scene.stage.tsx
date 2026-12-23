import { useState, type ReactNode } from "react";
import { Scene, type SceneRoom } from "../../dist/scene.js";

const svg = (width: number, height: number, inside: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${inside}</svg>`)}`;

const room: SceneRoom = {
  photo: svg(400, 300, `<rect width="400" height="300" fill="#876"/>`),
  size: [400, 300],
  screen: [
    [100, 60],
    [300, 80],
    [290, 200],
    [90, 190],
  ],
};
const shot = svg(
  400,
  1000,
  `<rect width="400" height="1000" fill="#fff"/><rect y="500" width="400" height="500" fill="#234"/>`,
);

/** A flat room with a tall page on its screen, or something live. */
export function Stage({ live = false }: { live?: boolean }): ReactNode {
  const [count, setCount] = useState(0);
  return live ? (
    <Scene room={room} label="A live page" width={400} defaultAwake>
      <button type="button" style={{ width: 400, height: 250 }} onClick={() => setCount(count + 1)}>
        Pressed {count}
      </button>
    </Scene>
  ) : (
    <Scene room={room} shot={shot} alt="A tall page" width={400} />
  );
}
