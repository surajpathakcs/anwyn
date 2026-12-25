// Which word is there, and when the next one comes.
import { useEffect, useRef, useState, type RefObject } from "react";
import { observeInView, useInView } from "../internal/in-view";
import { useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { load, play, shoot } from "./engine";
import { hold } from "./hold";
import type { Effect, Shot } from "./scene";
import { selecting, usePointer } from "./use-pointer";
import type { WordsEffect, WordsMark } from "./types";

export interface Places {
  root: RefObject<HTMLElement | null>;
  box: RefObject<HTMLSpanElement | null>;
  now: RefObject<HTMLSpanElement | null>;
  layer: RefObject<HTMLSpanElement | null>;
}
export interface Settings {
  words: readonly string[];
  effect: WordsEffect;
  every: number;
  when: "view" | "mount" | "hover";
  loop: boolean;
  mark: WordsMark;
  cells: number;
}
interface Shown {
  word: string;
  /** Its place among the words. */
  at: number;
  turn: number;
}

export function useWords(places: Places, settings: Settings): { word: string; resting: boolean } {
  const { root, box, now, layer } = places;
  const { words, effect, every, when, loop, mark } = settings;
  const still = useReducedMotion();
  const near = useInView(root);
  const [shown, setShown] = useState<Shown>({ word: words[0] ?? "", at: 0, turn: 0 });
  // Goes up when a change is over, or when the time wasn't right: then the wait begins again.
  const [round, setRound] = useState(0);
  const [held, setHeld] = useState(false);
  const index = useRef(0);
  const busy = useRef(false);
  const coming = useRef<{ from: Shot; effect: Effect; hold: number } | null>(null);
  const stop = useRef(() => {});
  const latest = useLatest({ settings, still, shown, near });
  const key = words.join("\u0000");

  // Always the newest one, so that a timer started long ago still knows the words of today.
  const go = useLatest((word: string): void => {
    const { settings: s, still: calm, near: seen } = latest.current;
    if (busy.current) return;
    busy.current = true;
    const swap = (): void => {
      busy.current = false;
      setShown(({ turn }) => ({ word, at: index.current, turn: turn + 1 }));
      setRound((n) => n + 1);
    };
    // Nobody is looking: it's simply the next word.
    if (calm || (!seen && s.effect !== "mark")) {
      swap();
      return;
    }
    load(s.effect).then(
      (loaded) => {
        if (!root.current || !box.current || !now.current || latest.current.settings.effect !== s.effect) {
          busy.current = false;
          return;
        }
        const old = latest.current.shown.word;
        const held = s.effect === "flip" ? null : hold(root.current, box.current, s.words);
        // The old word first takes the room it needs, so that the lines don't change on the way to the new one.
        const room = held?.get(old);
        if (room) box.current.style.minWidth = `${String(room)}px`;
        const from = shoot(box.current, now.current, old);
        coming.current = { from, effect: loaded, hold: held?.get(word) ?? 0 };
        setShown(({ turn }) => ({ word, at: index.current, turn: turn + 1 }));
      },
      // An effect that can't be fetched: the word still changes.
      swap,
    );
  });

  // The new word is in the page: from here on the engine shows how it came there.
  useIsoLayoutEffect(() => {
    const next = coming.current;
    coming.current = null;
    if (!next || !root.current || !box.current || !now.current || !layer.current) return;
    stop.current = play({
      root: root.current,
      box: box.current,
      now: now.current,
      layer: layer.current,
      effect: next.effect,
      from: next.from,
      text: shown.word,
      cells: latest.current.settings.cells,
      mark: latest.current.settings.mark,
      hold: next.hold,
      turn: shown.turn,
      still: false,
      onDone: () => {
        busy.current = false;
        setRound((n) => n + 1);
      },
    });
  }, [shown, latest, root, box, now, layer]);

  // Another effect, reduced motion or the end: what was drawn goes, and the word stands there as it is.
  useIsoLayoutEffect(() => {
    const over = layer.current;
    const wide = box.current;
    return () => {
      stop.current();
      busy.current = false;
      coming.current = null;
      over?.replaceChildren();
      if (wide) wide.style.minWidth = "";
    };
  }, [effect, mark, still, layer, box]);

  // Other words from the app: it changes to the one in the same place, unless this one is still among them.
  useEffect(() => {
    if (busy.current || still) return;
    const list = latest.current.settings.words;
    const at = list.indexOf(shown.word);
    if (at >= 0) index.current = list[index.current] === shown.word ? index.current : at;
    else {
      index.current = Math.max(0, Math.min(index.current, list.length - 1));
      const next = list[index.current] ?? "";
      if (next !== shown.word) go.current(next);
    }
  }, [key, shown, round, still, go, latest]);

  // A marker marks the first word too.
  useEffect(() => {
    if (effect !== "mark" || when === "hover" || still) return;
    if (when === "view" && !near) return;
    if (layer.current && !layer.current.firstChild) go.current(latest.current.shown.word);
  }, [effect, mark, when, near, still, layer, go, latest]);
  useEffect(() => {
    if (effect !== "mark" || !still) return;
    let over = false;
    void load("mark").then(
      (loaded) => {
        const at = { root: root.current, box: box.current, now: now.current, layer: layer.current };
        if (over || !at.root || !at.box || !at.now || !at.layer) return;
        const text = at.now.textContent;
        at.layer.replaceChildren();
        const from = shoot(at.box, at.now, text);
        const { cells } = latest.current.settings;
        play({
          ...at,
          box: at.box,
          root: at.root,
          now: at.now,
          layer: at.layer,
          effect: loaded,
          from,
          text,
          cells,
          mark,
          hold: 0,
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
  }, [effect, mark, still, key, root, box, now, layer, latest]);

  const last = !loop && shown.at >= words.length - 1;
  useEffect(() => {
    if (still || when === "hover" || words.length < 2 || last || held || busy.current) return;
    if (when === "view" && !near) return;
    const timer = setTimeout(() => {
      // Somebody is copying it: not under their hands.
      if (busy.current || selecting(root.current)) {
        setRound((n) => n + 1);
        return;
      }
      const list = latest.current.settings.words;
      index.current = (index.current + 1) % list.length;
      go.current(list[index.current]);
    }, every * 1000);
    return () => clearTimeout(timer);
  }, [still, when, words.length, key, held, near, last, every, round, go, latest, root]);

  const step = useLatest((): void => {
    if (busy.current || (words.length > 1 && !loop && index.current >= words.length - 1)) return;
    index.current = (index.current + 1) % Math.max(1, words.length);
    go.current(words[index.current] ?? "");
  });
  usePointer(root, when === "hover" ? "step" : "hold", still, setHeld, step);

  // Fetched a little before it's needed, so the first change isn't late.
  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    return observeInView(
      el,
      (inView) => {
        if (inView) load(effect).catch(() => undefined);
      },
      { rootMargin: "200px" },
    );
  }, [effect, still, root]);

  return {
    word: still ? (words.includes(shown.word) ? shown.word : (words[0] ?? "")) : shown.word,
    resting: last && when !== "hover",
  };
}
