// The pad's state and its verbs.

import { useEffect, useImperativeHandle, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useFormValue, type Held } from "../internal/form-value";
import { useLatest } from "../internal/ref";
import { BLANK, clear, draw, signed, undo, write, type Content } from "./content";
import { inkDrawing, typedDrawing, type Drawing, type Stroke } from "./drawing";
import { pictureOf, textWidth } from "./picture";
import type { SignatureLabels, SignatureProps } from "./types";

/** How long cleared strokes take to draw themselves out (ms). */
const LEAVING = 300;
const HAND = '"Segoe Script", "Bradley Hand", cursive';

interface State {
  content: Content;
  drawing: Drawing | null;
  /** What was last said aloud. */
  said: string;
}

export interface SignatureState extends State {
  /** Strokes on their way out. */
  leaving: readonly Stroke[];
  /** What a form knows of it. */
  held: Held;
  add: (stroke: Stroke) => void;
  write: (name: string) => void;
  clear: () => void;
  undo: () => void;
  swap: () => void;
  /** Empties everything for good, for a form's reset. */
  wipe: () => void;
}

export function useSignature(
  root: RefObject<HTMLElement | null>,
  { onChange, disabled, handle }: Pick<SignatureProps, "onChange" | "disabled" | "handle">,
  labels: SignatureLabels,
): SignatureState {
  const [state, setState] = useState<State>({ content: BLANK, drawing: null, said: "" });
  const [leaving, setLeaving] = useState<readonly Stroke[]>([]);
  // The truth between renders, so that a handle asked at once answers rightly.
  const now = useRef(state);
  const { ask, held } = useFormValue([state.drawing?.svg ?? ""]);
  const latest = useLatest({ onChange, disabled, labels });

  useEffect(() => {
    if (!leaving.length) return;
    const timer = setTimeout(() => setLeaving([]), LEAVING);
    return () => clearTimeout(timer);
  }, [leaving]);

  const drawingOf = (content: Content): Drawing | null => {
    if (!content.typing) return inkDrawing(content.strokes);
    const set = root.current ? getComputedStyle(root.current).getPropertyValue("--anwyn-signature-font").trim() : "";
    const font = set || HAND;
    return typedDrawing(content.name, font, textWidth(content.name.trim(), font));
  };

  const apply = (next: (content: Content) => Content, { aloud = true, theirs = true } = {}): void => {
    const before = now.current.content;
    const content = next(before);
    if (content === before) return;
    const drawing = drawingOf(content);
    const words = latest.current.labels;
    const count = content.strokes.length;
    const said = !aloud || content.typing ? "" : count ? words.signed(count) : words.empty;
    now.current = { content, drawing, said };
    if (theirs) ask([drawing?.svg ?? ""]);
    setState(now.current);
    latest.current.onChange?.(drawing && { svg: drawing.svg, strokes: content.typing ? 0 : count });
  };

  const verbs = {
    add: (stroke: Stroke) => {
      setLeaving([]);
      apply((c) => draw(c, stroke));
    },
    write: (name: string) => apply((c) => write(c, name), { aloud: false }),
    clear: () => {
      const { content } = now.current;
      if (latest.current.disabled || !signed(content)) return;
      if (!content.typing && !prefersReducedMotion()) setLeaving(content.strokes);
      apply(clear);
    },
    undo: () => {
      if (latest.current.disabled) return;
      setLeaving([]);
      apply(undo);
    },
    swap: () => {
      setLeaving([]);
      apply((c) => ({ ...c, typing: !c.typing }));
    },
    wipe: () => {
      setLeaving([]);
      apply((c) => (signed(c) || c.strokes.length || c.name || c.kept ? { ...BLANK, typing: c.typing } : c), {
        theirs: false,
      });
    },
  };

  useImperativeHandle(handle, () => ({
    clear: verbs.clear,
    undo: verbs.undo,
    toSVG: () => now.current.drawing?.svg ?? null,
    toBlob: (options) => (now.current.drawing ? pictureOf(now.current.drawing, options) : Promise.resolve(null)),
  }));

  return { ...state, leaving, held, ...verbs };
}
