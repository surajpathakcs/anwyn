import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPointerInput } from "./input";

function setup() {
  const drops: [number, number, number, number][] = [];
  const stones: [number, number][] = [];
  const root = { getBoundingClientRect: () => ({ left: 10, top: 20 }) } as HTMLElement;
  const input = createPointerInput({
    root,
    content: null,
    still: false,
    hasWater: () => true,
    dropPx: (...d) => drops.push(d),
    stone: (x, y) => stones.push([x, y]),
  });
  const at = (clientX: number, clientY: number, timeStamp: number): PointerEvent =>
    ({ clientX, clientY, timeStamp, isPrimary: true, pointerType: "mouse", button: 0 }) as PointerEvent;
  return { input, at, drops, stones };
}

describe("pond pointer input", () => {
  it("leaves a drop every 6px along the path", () => {
    const { input, at, drops } = setup();
    input.move(at(10, 20, 0));
    input.move(at(22, 20, 1000 / 60));
    assert.deepEqual(drops, [
      [6, 0, 6, 48],
      [12, 0, 6, 48],
    ]);
  });

  it("drops a stone for a quick tap, not for a drag", () => {
    const { input, at, stones } = setup();
    input.down(at(60, 70, 0));
    input.up(at(62, 70, 100));
    input.down(at(60, 70, 200));
    input.up(at(90, 70, 300));
    assert.deepEqual(stones, [[52, 50]]);
  });
});
