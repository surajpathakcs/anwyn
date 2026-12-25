// The editor itself: it holds the text, draws it, and tells who listens. Everything that changes the text comes by here.
// No React, which only draws what's around it.
import { EVERYTHING, allowing } from "./allow";
import { insertText, remove } from "./edit";
import { cutTo } from "./room";
import type { Look, Rules } from "./look";
import { markdown } from "./form";
import {
  caret,
  isCaret,
  isSame,
  lengthOf,
  spanOf,
  textOf,
  within,
  type Doc,
  type Point,
  type Selection,
  type State,
} from "./model";
import { boxAt, draw, select, selectionIn } from "./page";
import { pastOf, type Act } from "./past";
import { read } from "./read";
import { reveal } from "./reveal";
import { takeFrom } from "./take";
import { write } from "./tree";

interface Next extends Partial<State> {
  isFull?: boolean;
}

export type Core = ReturnType<typeof coreOf>;

export function coreOf(html: string, rules: Rules = { allow: allowing(EVERYTHING), most: Infinity, isLocked: false }) {
  const doc = read(html, rules.allow);
  const start: Point = { block: 0, at: 0 };
  let look: Look = {
    ...{ doc, sel: caret(start), style: null, html: write(doc), isFull: false },
    can: { back: false, on: false },
  };
  let now = rules;
  let root: HTMLElement | null = null;
  /** What the app gave, while the text is still that. It may be written in another way than ours. */
  let given: string | null = html;
  /** What it was before the last change, in case the app won't have it. */
  let before: { state: State; html: string; given: string | null; isStep: boolean } | null = null;
  let composing: { size: number; isAdded: boolean } | null = null;
  const past = pastOf();
  const heard = new Set<() => void>();
  /** How much of the window our own tools cover. */
  let cover: () => { over: number; under: number } = () => ({ over: 0, under: 0 });

  const state = (): State => ({ doc: look.doc, sel: look.sel, style: look.style });
  const isHere = (): boolean => root !== null && root === document.activeElement;
  const show = (): void => {
    if (!root || composing) return;
    draw(root, look.doc);
    if (isHere()) select(root, look.sel);
  };
  const set = (next: Next): void => {
    const isNew = next.doc !== undefined && next.doc !== look.doc;
    look = { ...look, ...next, html: isNew ? write(next.doc ?? look.doc) : look.html, can: past.can() };
    for (const hear of heard) hear();
  };
  /** Draws what `next` is, keeps the caret in view and tells the app. */
  const put = (next: Next, isStep = false): void => {
    before = { state: state(), html: look.html, given, isStep };
    given = null;
    set({ isFull: false, ...next });
    show();
    if (root && isHere() && !composing) reveal(root, boxAt(root, look.sel.focus), cover());
    if (look.html !== before.html) now.onValueChange?.(look.html);
  };

  const change = (next: Next, act: Act = "other", isWord = false): void => {
    const isChanged = next.doc !== undefined && next.doc !== look.doc;
    if (!isChanged) {
      if (next.style) past.rest();
      set(next);
      show();
      return;
    }
    const isStep = !composing?.isAdded && past.add(state(), act, performance.now(), isWord);
    if (composing) composing.isAdded = true;
    put({ style: null, ...next }, isStep);
  };

  /** Reads Markdown out of what was just typed. That is a step of its own, so it can be undone alone. */
  const shape = (typed: string): void => {
    if (composing || !/[ `*]$/.test(typed)) return;
    const found = markdown(look.doc, look.sel.focus, now.allow);
    if (found) change({ doc: found.doc, sel: caret(found.caret), style: found.style ?? null });
  };

  const type = (text: string, over: Selection = look.sel): void => {
    const span = spanOf(over);
    const taken = isSame(span.from, span.to) ? look.doc : remove(look.doc, span).doc;
    const room = now.most - lengthOf(taken);
    const fits = cutTo(text, room);
    if (fits === "" && text !== "") {
      set({ isFull: text.length > 1 });
      return;
    }
    const isWord = /\s$/.test(textOf(look.doc[span.from.block]).slice(0, span.from.at)) && /\S/.test(text);
    const { doc: next, caret: at } = insertText(look.doc, span, fits, look.style ?? undefined);
    change({ doc: next, sel: caret(at), isFull: fits !== text }, "type", isWord);
    shape(fits);
  };

  /** The browser has written in the page, as it must while a word is composed. Reads what became of the text. */
  const take = (): void => {
    if (!root) return;
    const { typed, ...next } = takeFrom(root, look, now.allow);
    change(next, typed === "" ? "erase" : "type");
    shape(typed);
  };

  return {
    subscribe: (hear: () => void) => {
      heard.add(hear);
      return () => void heard.delete(hear);
    },
    look: () => look,
    rules: () => now,
    rule: (next: Rules) => {
      now = next;
    },
    root: () => root,
    attach: (el: HTMLElement | null, covered?: typeof cover) => {
      root = el;
      if (covered) cover = covered;
      show();
    },
    isComposing: () => composing !== null,

    /** Takes in where the browser has the caret. */
    sync: (): void => {
      // While a tool has the focus, a selection that slips as the text is drawn again is nobody's wish.
      const isMeant = !composing && (isHere() || now.isLocked);
      const sel = root && isMeant ? selectionIn(root) : null;
      if (!sel || (isSame(sel.anchor, look.sel.anchor) && isSame(sel.focus, look.sel.focus))) return;
      past.rest();
      set({ sel: { anchor: within(look.doc, sel.anchor), focus: within(look.doc, sel.focus) }, style: null });
    },
    select: (sel: Selection): void => {
      set({ sel, style: null });
      show();
    },
    focus: (): void => {
      root?.focus({ preventScroll: true });
      show();
    },
    change,
    type,
    take: (): void => {
      take();
      show();
    },
    compose: (isOn: boolean): void => {
      if (isOn) {
        composing = { size: lengthOf(look.doc), isAdded: false };
        past.rest();
        return;
      }
      if (!composing) return;
      const { size } = composing;
      take();
      composing = null;
      // It couldn't be stopped at the limit, so what's too much goes now.
      const over = lengthOf(look.doc) - Math.max(now.most, size);
      const { block, at } = look.sel.focus;
      if (over > 0 && isCaret(look.sel)) {
        const { doc: next, caret: to } = remove(look.doc, {
          from: { block, at: Math.max(0, at - over) },
          to: { block, at },
        });
        put({ doc: next, sel: caret(to), isFull: true });
      }
      show();
      shape(textOf(look.doc[look.sel.focus.block]).slice(0, look.sel.focus.at));
      past.rest();
    },
    step: (way: "back" | "on"): void => {
      const next = past[way](state());
      if (next) put(next);
    },
    /** What the app holds. It may be what we told it, what it was before, or something new. */
    give: (value: string): void => {
      if (composing || value === look.html || value === given) return;
      if (before && (value === before.given || value === before.html)) {
        // It wouldn't have the last change.
        const { state: old, given: held, isStep } = before;
        if (isStep) past.drop();
        set(old);
        given = held ?? value;
        before = null;
      } else {
        past.clear();
        const next: Doc = read(value, now.allow);
        const sel = { anchor: within(next, look.sel.anchor), focus: within(next, look.sel.focus) };
        set({ doc: next, sel, style: null, isFull: false });
        given = value;
        before = null;
      }
      show();
    },
    /** As a visitor's own act, such as a reset. */
    start: (value: string): void => {
      past.clear();
      const next = read(value, now.allow);
      put({ doc: next, sel: caret(start), style: null });
      past.clear();
    },
  };
}
