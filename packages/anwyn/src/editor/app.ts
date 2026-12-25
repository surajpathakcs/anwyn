// What an app that keeps the text itself does with what it's told. It may take it at once, a little later, out of order
// or not at all, and it may have something else in mind. No React.

/** So long an app may be silent before that's its answer (ms). */
const PATIENCE = 1000;
/** So long what we told it may still come back (ms). */
const LONG = 10_000;

interface Ours<T> {
  /** The text as the app would write it. */
  name: () => string;
  isOurs: (value: string) => boolean;
  /** While a word is composed nothing can be put in its place. */
  isBusy: () => boolean;
  save: () => T;
  load: (was: T, value: string) => void;
  /** `isReply`: it's what the app made of our last change, and no change of its own. */
  read: (value: string, isReply: boolean) => void;
  say: () => void;
}

export function appOf<T>(ours: Ours<T>) {
  /** What it holds. Null if it leaves the text to us. */
  let held: string | null = null;
  /** The texts we've had. `due`: how often it was told of this one and hasn't given it back yet. */
  const had = new Map<string, { was: T; at: number; due: number }>();
  let last = "";
  /** It was told something, and hasn't been heard since. */
  let isAsked = false;
  /** It has had the text as it is now, whatever it holds since. */
  let isKnown = true;
  /** It answers at once, so when it doesn't take a change it has refused it. */
  let isQuick = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const isTaken = (): boolean => held === null || ours.isOurs(held);
  const wait = (turns = 4): void => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (isTaken() || ours.isBusy()) return;
      // In turns: on a page that hung for a second, the answer may be there and only not have been heard.
      if (turns > 1) wait(turns - 1);
      // It had our text, and then an older one came in late.
      else if (isKnown) tell();
      else goBack();
    }, PATIENCE / 4);
  };
  const keep = (told = 0): void => {
    if (held === null) return;
    const now = performance.now();
    const due = (had.get(ours.name())?.due ?? 0) + told;
    had.set(ours.name(), { was: ours.save(), at: now, due });
    for (const [html, { at }] of had) if (now - at > LONG && html !== held) had.delete(html);
  };
  const tell = (): void => {
    if (held !== null) {
      last = ours.name();
      isAsked = true;
      isKnown = false;
      keep(1);
      wait();
    }
    ours.say();
  };
  /** To what the app holds. */
  const goBack = (): void => {
    if (held === null || ours.isBusy()) return;
    isKnown = true;
    const found = had.get(held);
    if (found) ours.load(found.was, held);
    else ours.read(held, false);
  };

  return {
    /** Call it before the text changes: this is what the app may want back. */
    keep: () => keep(),
    tell,
    give: (value: string): void => {
      const isAnswer = isAsked;
      const isSame = value === held;
      const found = had.get(value);
      const isEcho = !isSame && found !== undefined && found.due > 0;
      isAsked = false;
      held = value;
      if (isEcho) found.due--;
      if (ours.isOurs(value)) {
        clearTimeout(timer);
        isKnown = true;
        if (isEcho) isQuick = isAnswer;
      } else if (isSame) {
        if (isAnswer && isQuick) goBack();
      } else if (isEcho && value === last) {
        // We had given up on it, and nothing was written since.
        isQuick = false;
        goBack();
      } else if (isEcho && !isQuick) wait();
      else {
        const isReply = !isKnown;
        if (isAnswer) isQuick = true;
        // What it makes of half a word is no use: it will be told the whole.
        if (isReply && ours.isBusy()) return;
        clearTimeout(timer);
        isKnown = true;
        ours.read(value, isReply);
      }
    },
    /** The word is composed. */
    resume: (): void => {
      if (isAsked || isTaken()) return;
      if (isQuick) goBack();
      else wait();
    },
    stop: () => clearTimeout(timer),
  };
}
