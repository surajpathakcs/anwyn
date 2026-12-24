// The list of tags to choose from: which are in it, whether it's open, and which one the keys are on.
import { useEffect, useState, type RefObject } from "react";
import { find } from "../internal/find";
import { sameTags } from "./ids";
import type { Box } from "../internal/place";
import { rowAfter, useSideList } from "../internal/use-side-list";

/** How long typing has to stop before the number of suggestions is said, in milliseconds. */
const PAUSE = 400;

interface Options {
  /** All there are. Undefined: there is no list at all. */
  suggestions: readonly string[] | undefined;
  /** The ones not to offer. */
  tags: readonly string[];
  text: string;
  isFixed: boolean;
  box: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  results: (count: number) => string;
}

export interface Suggestions {
  phase: "closed" | "open" | "leaving";
  isOpen: boolean;
  /** What the rows were found by. */
  text: string;
  rows: readonly string[];
  /** -1: none. Enter then takes what's typed. */
  active: number;
  said: string;
  open: (by: "typed" | "all") => void;
  close: () => void;
  point: (index: number) => void;
  /** Goes to another row, opening the list first if it's closed. False if the key does nothing here. */
  walk: (key: string) => boolean;
}

/** The row that's typed in, as wide as the field. The first and the last reach to the field's own edges. */
function rowOf(box: HTMLElement | null): Box | null {
  const line = box?.querySelector<HTMLElement>(".anwyn-tag-line");
  if (!box || !line) return null;
  const [around, row] = [box.getBoundingClientRect(), line.getBoundingClientRect()];
  const top = row.top - around.top < row.height * 1.5 ? around.top : row.top;
  const bottom = around.bottom - row.bottom < row.height ? around.bottom : row.bottom;
  return { left: around.left, width: around.width, top, height: bottom - top };
}

export function useSuggestions(options: Options): Suggestions {
  const { suggestions = [], tags, text, isFixed, box, panel, results } = options;
  /** Typing opens it for as long as there's text; a press or an arrow, until it's closed. */
  const [wanted, setWanted] = useState<false | "typed" | "all">(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const here = new Set(tags.map((tag) => tag.toLowerCase()));
  const rows =
    wanted === "all" || (wanted && text)
      ? find(
          suggestions.filter((tag) => !here.has(tag.toLowerCase())),
          text,
          (tag) => tag,
        )
      : [];
  const isOpen = !isFixed && rows.length > 0;
  // What it had, for as long as it takes to leave.
  const [last, setLast] = useState({ rows, text });
  if (isOpen && (last.text !== text || !sameTags(last.rows, rows))) setLast({ rows, text });
  const active = isOpen && pointed !== null ? rows.indexOf(pointed) : -1;
  const close = (): void => {
    setWanted(false);
    setPointed(null);
  };
  const phase = useSideList({ isOpen, panel, field: box, spot: () => rowOf(box.current), isWide: true, onAway: close });

  const found = isOpen && text ? results(rows.length) : "";
  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(() => setSaid(found), PAUSE);
    return () => clearTimeout(timer);
  }, [found]);

  return {
    phase,
    isOpen,
    text: isOpen ? text : last.text,
    rows: isOpen ? rows : last.rows,
    active,
    said: found ? said : "",
    open: (by) => {
      setWanted(by);
      setPointed(null);
    },
    close,
    point: (index) => setPointed(rows[index]),
    walk: (key) => {
      if (suggestions.length === 0 || isFixed) return false;
      if (!isOpen) {
        if (key !== "ArrowDown" && key !== "ArrowUp") return false;
        setWanted("all");
        return true;
      }
      const to = rowAfter(key, active, rows.length);
      if (to === null) return false;
      setPointed(rows[to]);
      return true;
    },
  };
}
