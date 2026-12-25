// Puts text on the clipboard by whatever way the browser has. No React.

/** Longer than this and `value` isn't coming (ms). */
export const PATIENCE = 10_000;

export type Outcome =
  | { copied: true; text: string }
  /** `text` is null if it was never got. */
  | { copied: false; text: string | null };

function inTime(promise: PromiseLike<string>): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("too long")), PATIENCE);
    promise.then(
      (text) => {
        clearTimeout(timer);
        resolve(text);
      },
      (reason: unknown) => {
        clearTimeout(timer);
        reject(reason instanceof Error ? reason : new Error(String(reason)));
      },
    );
  });
}

/** The old way, for pages without a clipboard: select it somewhere and ask the browser to copy. */
function byHand(text: string, beside: Element): boolean {
  if (!("execCommand" in document)) return false;
  const held = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  // Beside the button, so that a modal dialog round it lets it be selected.
  beside.append(area);
  area.focus({ preventScroll: true });
  area.select();
  let done: boolean;
  try {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only way there is without a clipboard
    done = document.execCommand("copy");
  } catch {
    done = false;
  }
  area.remove();
  held?.focus({ preventScroll: true });
  return done;
}

async function put(text: string, beside: Element): Promise<Outcome> {
  try {
    await navigator.clipboard.writeText(text);
    return { copied: true, text };
  } catch {
    // Not there on an insecure page, or not allowed.
    return { copied: byHand(text, beside), text };
  }
}

/** Call it from the press itself: Safari only lets the clipboard be asked for there. */
export function write(value: string | (() => string | Promise<string>), beside: Element): Promise<Outcome> {
  const none: Outcome = { copied: false, text: null };
  let got: string | Promise<string>;
  try {
    got = typeof value === "function" ? value() : value;
  } catch {
    return Promise.resolve(none);
  }
  if (typeof got === "string") return put(got, beside);

  const text = inTime(got);
  const later = (): Promise<Outcome> =>
    text.then(
      (found) => put(found, beside),
      () => none,
    );
  // The clipboard is asked now, and given the words when they come.
  // An insecure page has no clipboard at all, whatever the types say.
  const board = (navigator as { clipboard?: Partial<Clipboard> }).clipboard;
  if (typeof ClipboardItem !== "undefined" && typeof board?.write === "function") {
    try {
      const blob = text.then((found) => new Blob([found], { type: "text/plain" }));
      blob.catch(() => undefined);
      return navigator.clipboard
        .write([new ClipboardItem({ "text/plain": blob })])
        .then(async () => ({ copied: true, text: await text }), later);
    } catch {
      return later();
    }
  }
  return later();
}
