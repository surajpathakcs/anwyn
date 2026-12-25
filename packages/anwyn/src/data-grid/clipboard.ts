// Copy, cut and paste: by the browser's own events, and by the buttons.
import type { ClipboardEvent } from "react";
import type { Grid } from "./use-grid";
import type { Verbs } from "./use-verbs";

export function clipboardOf<Row>({ now, setSaid }: Grid<Row>, verbs: Verbs) {
  /** Not while typing: then it's the field's own. */
  const ours = (event: ClipboardEvent): boolean => {
    const { rows, editing } = now.current;
    if (rows.length === 0 || editing || !(event.target as Element).closest("[data-focus]")) return false;
    event.preventDefault();
    return true;
  };
  const put = (event: ClipboardEvent): void => {
    const { text, html } = verbs.copy();
    event.clipboardData.setData("text/plain", text);
    event.clipboardData.setData("text/html", html);
  };
  /** Without a key the browser may ask first, or say no. */
  const reach = (act: () => Promise<void>): void => {
    const no = (): void => setSaid({ text: now.current.say.clipboard, loud: true });
    if ("clipboard" in navigator) act().catch(no);
    else no();
  };

  return {
    on: {
      onCopy: (event: ClipboardEvent): void => {
        if (ours(event)) put(event);
      },
      onCut: (event: ClipboardEvent): void => {
        if (!ours(event)) return;
        put(event);
        verbs.clear();
      },
      onPaste: (event: ClipboardEvent): void => {
        if (ours(event)) verbs.paste(event.clipboardData.getData("text/plain"));
      },
    },
    copy: (): void => reach(() => navigator.clipboard.writeText(verbs.copy().text)),
    paste: (): void => reach(async () => verbs.paste(await navigator.clipboard.readText())),
  };
}
