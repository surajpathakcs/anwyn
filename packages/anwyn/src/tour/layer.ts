// Holds the dialog in the top layer: modal, or with one thing left within reach. No React.

export interface Layer {
  /** Modal, unless there's a thing the visitor may press. `over` is what it must be above. */
  show(press: Element | null, over: Element | null): void;
  /** Gives the page back, though the dialog stays. */
  release(): void;
  /** True if the browser closed it by itself. */
  dropped(): boolean;
  close(): void;
}

/** Makes everything inert but the kept elements and what holds them. Returns the undoing. */
function fence(keep: readonly Element[]): () => void {
  const path = new Set<Element>();
  for (const el of keep) for (let at: Element | null = el; at; at = at.parentElement) path.add(at);
  const made: Element[] = [];
  for (const el of path) {
    if (el === document.body || el === document.documentElement) continue;
    for (const other of el.parentElement?.children ?? []) {
      if (path.has(other) || other.hasAttribute("inert")) continue;
      other.setAttribute("inert", "");
      made.push(other);
    }
  }
  return () => {
    for (const el of made) el.removeAttribute("inert");
  };
}

export function createLayer(dialog: HTMLDialogElement): Layer {
  let mode: "closed" | "modal" | "open" = "closed";
  let unfence: (() => void) | null = null;

  const release = (): void => {
    unfence?.();
    unfence = null;
  };
  const close = (): void => {
    release();
    if (mode === "open" && dialog.hasAttribute("popover")) {
      if ("hidePopover" in dialog) dialog.hidePopover();
      dialog.removeAttribute("popover");
    }
    if (dialog.open) dialog.close();
    mode = "closed";
  };

  return {
    show(press, over) {
      release();
      const next = press ? "open" : "modal";
      // Something else went into the top layer, holding the thing: go back above it.
      const covered = !!over?.closest("dialog[open], [popover]");
      if (next !== mode || covered) {
        close();
        mode = next;
        if (next === "modal") dialog.showModal();
        else if ("showPopover" in dialog) {
          dialog.setAttribute("popover", "manual");
          dialog.showPopover();
        } else (dialog as HTMLDialogElement).show();
      }
      if (press) unfence = fence([press, dialog]);
    },
    release,
    dropped: () => mode === "modal" && !dialog.open,
    close,
  };
}
