// Which word is there, and when the next one comes.
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useInView } from "../internal/in-view";
import { useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { load, play, shoot } from "./engine";
import type { Board } from "./board";
import { keep, type Room } from "./hold";
import type { Effect, Shot } from "./scene";
import { useAhead } from "./use-ahead";
import { useMark } from "./use-mark";
import { CONTROL, selecting, usePointer } from "./use-pointer";
import { useRoom } from "./use-room";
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
  /** How many times through the words. */
  most: number;
  mark: WordsMark;
  boardFor: (columns?: number) => Board;
}
interface Shown {
  word: string;
  /** How many words since the first: it goes on counting when they begin again. */
  at: number;
  turn: number;
}

const never = (): (() => void) => () => undefined;
/** The word at a place that goes on counting. */
const nth = (list: readonly string[], at: number): string => list.at(at % list.length) ?? "";

export function useWords(places: Places, settings: Settings) {
  const { root, box, now, layer } = places;
  const { words, effect, every, when, most, mark } = settings;
  const still = useReducedMotion();
  const near = useInView(root);
  const [shown, setShown] = useState<Shown>({ word: words[0] ?? "", at: 0, turn: 0 });
  // Goes up when a change is over, or when the time wasn't right: then the wait begins again.
  const [round, setRound] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const index = useRef(0);
  const busy = useRef(false);
  const coming = useRef<{ from: Shot; effect: Effect; room?: Room } | null>(null);
  const stop = useRef(() => {});
  const { fit, rooms, measure } = useRoom(places, settings, { word: shown.word, round, still, busy });
  const latest = useLatest({ settings, still, shown, near, fit });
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
        // What's round it may be other text by now.
        measure.current();
        const from = shoot(box.current, now.current, old);
        coming.current = { from, effect: loaded, room: rooms.current.get(word) };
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
      board: latest.current.settings.boardFor(latest.current.fit?.columns),
      mark: latest.current.settings.mark,
      room: next.room,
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
      if (wide) keep(wide);
    };
  }, [effect, mark, still, layer, box]);

  // Other words from the app: it changes to the one in the same place, unless this one is still among them.
  useEffect(() => {
    if (busy.current || still) return;
    const list = latest.current.settings.words;
    const at = list.indexOf(shown.word);
    if (at >= 0) index.current = nth(list, index.current) === shown.word ? index.current : at;
    else {
      index.current = Math.max(0, Math.min(index.current, list.length - 1));
      const next = nth(list, index.current);
      if (next !== shown.word) go.current(next);
    }
  }, [key, shown, round, still, go, latest]);

  useMark(places, settings, { word: shown.word, near, still, go });

  const last = words.length < 2 || shown.at >= most * words.length - 1;
  useEffect(() => {
    if (still || when === "hover" || last || held || paused || busy.current) return;
    if (when === "view" && !near) return;
    const timer = setTimeout(() => {
      // Somebody is copying it: not under their hands.
      if (busy.current || selecting(root.current)) {
        setRound((n) => n + 1);
        return;
      }
      const list = latest.current.settings.words;
      go.current(nth(list, ++index.current));
    }, every * 1000);
    return () => clearTimeout(timer);
  }, [still, when, key, held, paused, near, last, every, round, go, latest, root]);

  const step = useLatest((): void => {
    if (busy.current || (words.length > 1 && most === 1 && index.current >= words.length - 1)) return;
    go.current(nth(words, ++index.current));
  });
  const toggle = (): void => {
    if (paused || !last) setPaused(!paused);
    else {
      // All of it is over: once more through the words.
      index.current -= words.length;
      setShown((was) => ({ ...was, at: index.current }));
    }
  };
  // At the end a tap is only a tap.
  const tap = useLatest(() => {
    if (!last) toggle();
  });
  usePointer(root, when === "hover" ? "step" : "hold", still, setHeld, tap, step);
  // In a link or a button there can't be another button: there the focus itself holds the word.
  const alone = useSyncExternalStore(
    never,
    () => root.current !== null && !root.current.closest(CONTROL),
    () => false,
  );

  useAhead(places, settings, { near, still, busy, columns: fit?.columns });

  return {
    word: still ? (words.includes(shown.word) ? shown.word : (words[0] ?? "")) : shown.word,
    fit,
    resting: (last || paused) && when !== "hover",
    toggle: alone && !still && when !== "hover" && words.length > 1 ? toggle : null,
  };
}
