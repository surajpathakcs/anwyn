// The editor itself: it holds the text, draws it, and tells who listens. Everything that changes the text comes by here.
// No React, which only draws what's around it.
import { EVERYTHING, allowing } from "./allow";
import { appOf } from "./app";
import { insertText, remove } from "./edit";
import { cutTo, overOf } from "./room";
import type { Look, Next, Rules } from "./look";
import { markdown } from "./form";
import { caret, isSame, lengthOf, spanOf, textOf, type Point, type Selection, type State } from "./model";
import { pastOf, type Act, type Steps } from "./past";
import { read } from "./read";
import { takeFrom } from "./take";
import { trace } from "./trace";
import { write } from "./tree";
import { viewOf } from "./view";

const START: Point = { block: 0, at: 0 };

export type Core = ReturnType<typeof coreOf>;

export function coreOf(html: string, rules: Rules = { allow: allowing(EVERYTHING), most: Infinity, isLocked: false }) {
  const doc = read(html, rules.allow);
  let look: Look = {
    ...{ doc, sel: caret(START), style: null, html: write(doc), isFull: false },
    can: { back: false, on: false },
  };
  let now = rules;
  /** What the app gave, while the text is still that. It may be written in another way than ours. */
  let given: string | null = html;
  let composing: { size: number; isAdded: boolean } | null = null;
  /** What the app did meanwhile. It waits for the end, and until then the app is told nothing it might take instead. */
  let waiting: (() => void) | null = null;
  const past = pastOf();
  const heard = new Set<() => void>();
  /** What the text has been through the sieve for. */
  let sifted = rules.allow;

  const state = (): State => ({ doc: look.doc, sel: look.sel, style: look.style });
  const { show, ...view } = viewOf(
    () => look,
    () => composing !== null,
  );
  const set = (next: Next): void => {
    const isNew = next.doc !== undefined && next.doc !== look.doc;
    look = { ...look, ...next, html: isNew ? write(next.doc ?? look.doc) : look.html, can: past.can() };
    for (const hear of heard) hear();
  };
  const soon = (act: () => void): void => {
    if (composing) waiting = act;
    else act();
  };
  /** The app's own text. The caret stays with its words, and undo gives back what was there. */
  const receive = (value: string, isReply: boolean): void => {
    const next = read(value, now.allow);
    if (write(next) !== look.html) {
      if (!isReply) past.add(state(), "other", performance.now());
      const { doc: was, sel } = look;
      const moved = { anchor: trace(was, next, sel.anchor), focus: trace(was, next, sel.focus) };
      set({ doc: next, sel: moved, style: null, isFull: false });
    }
    given = value;
    show();
  };
  /** Less may be allowed than before, or more: what the app gave has it still. */
  const sift = (): void => {
    if (composing || sifted === now.allow) return;
    sifted = now.allow;
    past.clear();
    receive(given ?? look.html, true);
    set({});
  };
  const app = appOf<State & { steps: Steps }>({
    name: () => given ?? look.html,
    isOurs: (value) => value === look.html || value === given,
    isBusy: () => composing !== null,
    save: () => ({ ...state(), steps: past.save() }),
    load: ({ steps, ...was }, value) => {
      past.load(steps);
      set(was);
      given = value;
      show();
    },
    read: (value, isReply) => soon(() => receive(value, isReply)),
    say: () => now.onValueChange?.(look.html),
  });
  /** Draws what `next` is, keeps the caret in view and tells the app. */
  const put = (next: Next): void => {
    const was = look.html;
    given = null;
    set({ isFull: false, ...next });
    show();
    view.reveal();
    if (look.html !== was && !waiting) app.tell();
  };

  const change = (next: Next, act: Act = "other", isWord = false): void => {
    if (next.doc === undefined || next.doc === look.doc) {
      if (next.style) past.rest();
      set(next);
      show();
      return;
    }
    app.keep();
    if (!composing?.isAdded) past.add(state(), act, performance.now(), isWord);
    if (composing) composing.isAdded = true;
    put({ style: null, ...next });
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
    const root = view.root();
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
      sift();
    },
    root: view.root,
    attach: (...to: Parameters<typeof view.attach>): void => {
      if (!to[0]) app.stop();
      view.attach(...to);
    },
    isComposing: () => composing !== null,

    /** Takes in where the browser has the caret. */
    sync: (): void => {
      const sel = view.moved(now.isLocked);
      if (!sel) return;
      past.rest();
      set({ sel, style: null });
    },
    select: (sel: Selection): void => {
      set({ sel, style: null });
      show();
    },
    focus: view.focus,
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
      const over = overOf(look, Math.max(now.most, size));
      if (over) {
        const { doc: next, caret: to } = remove(look.doc, over);
        put({ doc: next, sel: caret(to), isFull: true });
      }
      show();
      const act = waiting;
      waiting = null;
      if (act) act();
      else shape(textOf(look.doc[look.sel.focus.block]).slice(0, look.sel.focus.at));
      past.rest();
      app.resume();
      sift();
    },
    step: (way: "back" | "on"): void => {
      app.keep();
      const next = past[way](state());
      if (next) put(next);
    },
    /** What the app holds. It may be what we told it, now or a while ago, what it was before, or something new. */
    give: app.give,
    /** As a visitor's own act, such as a reset. */
    start: (value: string): void => {
      soon(() => {
        app.keep();
        past.clear();
        put({ doc: read(value, now.allow), sel: caret(START), style: null });
        past.clear();
        set({});
      });
    },
  };
}
