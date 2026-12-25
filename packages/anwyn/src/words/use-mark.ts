// A marker marks the first word too, and with reduced motion the mark is simply there.
import { useEffect, type RefObject } from "react";
import { load, play, shoot } from "./engine";
import type { Places, Settings } from "./use-words";

export function useMark(
  { root, box, now, layer }: Places,
  { words, effect, when, mark, boardFor }: Settings,
  { word, near, still, go }: { word: string; near: boolean; still: boolean; go: RefObject<(word: string) => void> },
): void {
  const marks = effect === "mark";
  useEffect(() => {
    if (!marks || when === "hover" || still || (when === "view" && !near)) return;
    if (layer.current && !layer.current.firstChild) go.current(word);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new word brings its own mark
  }, [marks, mark, when, near, still, layer, go]);
  useEffect(() => {
    if (!marks || !still) return;
    let over = false;
    void load("mark").then(
      (effect) => {
        const at = { root: root.current, box: box.current, now: now.current, layer: layer.current };
        if (over || !at.root || !at.box || !at.now || !at.layer) return;
        const text = at.now.textContent;
        at.layer.replaceChildren();
        play({
          root: at.root,
          box: at.box,
          now: at.now,
          layer: at.layer,
          effect,
          from: shoot(at.box, at.now, text),
          text,
          board: boardFor(),
          mark,
          turn: 0,
          still: true,
          onDone: () => {},
        });
      },
      () => undefined,
    );
    return () => {
      over = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the words, not the list they come in
  }, [marks, mark, still, words.join("\u0000"), root, box, now, layer]);
}
