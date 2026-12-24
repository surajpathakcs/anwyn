// Puts the dialog up, takes the light to each step, and listens for keys and presses.
import { useEffect, useRef, type RefObject } from "react";
import { focusBack, watchPointed } from "../internal/focus-back";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { createLayer, type Layer } from "./layer";
import { createLight, type Light } from "./spot";
import type { TourStep } from "./types";
import type { Shown } from "./use-walk";

interface Refs {
  dialog: RefObject<HTMLDialogElement | null>;
  light: RefObject<HTMLDivElement | null>;
  card: RefObject<HTMLDivElement | null>;
  body: RefObject<HTMLDivElement | null>;
  title: RefObject<HTMLHeadingElement | null>;
}

interface Stage {
  open: boolean;
  shown: Shown | null;
  step: TourStep | undefined;
  cross: () => void;
  move: (by: 1 | -1) => void;
  leave: () => void;
  lastPress: () => HTMLElement | null;
  onGone: () => void;
}

/** Fields that use the arrow keys for themselves. */
const TYPED = "input, textarea, select, [contenteditable], [role=slider], [role=spinbutton]";

export function useStage(refs: Refs, { open, shown, step, cross, move, leave, lastPress, onGone }: Stage): () => void {
  const stage = useRef<{ layer: Layer; light: Light } | null>(null);
  const latest = useLatest({ step, move, leave, onGone });
  const { dialog, light, card, body, title } = refs;

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !light.current || !card.current || !body.current) return;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const opener = lastPress() ?? focused;
    const watch = watchPointed(el);
    const layer = createLayer(el);
    const parts = { dialog: el, light: light.current, card: card.current, body: body.current };
    const made = { layer, light: createLight(parts, prefersReducedMotion) };
    stage.current = made;
    layer.show(null, null);
    return () => {
      made.light.dispose();
      layer.close();
      watch.stop();
      stage.current = null;
      focusBack(opener, watch.pointed());
    };
  }, [dialog, light, card, body, lastPress]);

  const at = shown?.at;
  const target = shown?.target ?? null;
  useIsoLayoutEffect(() => {
    if (at === undefined || !stage.current) return;
    const press = latest.current.step?.press ? target : null;
    stage.current.layer.show(press, target);
    cross();
    stage.current.light.aim(target, latest.current.step?.side);
    title.current?.focus({ preventScroll: true });
    if (!press) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // After the thing's own handlers have had the click.
    const pressed = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current.move(1));
    };
    press.addEventListener("click", pressed);
    return () => {
      press.removeEventListener("click", pressed);
      clearTimeout(timer);
    };
  }, [at, target, latest, cross, title]);

  useEffect(() => {
    const now = stage.current;
    if (open || !now) return;
    let wanted = true;
    now.layer.release();
    void now.light.leave().then(() => {
      if (wanted) latest.current.onGone();
    });
    return () => {
      wanted = false;
      now.light.stay();
    };
  }, [open, latest]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        latest.current.leave();
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const from = event.target instanceof Element ? event.target : document.body;
      const ours = from === document.body || dialog.current?.contains(from);
      if (!ours || from.closest(TYPED) || event.altKey || event.ctrlKey || event.metaKey) return;
      const rtl = dialog.current !== null && getComputedStyle(dialog.current).direction === "rtl";
      const by = (event.key === "ArrowRight") !== rtl ? 1 : -1;
      // A press step is gone past by pressing.
      if (by === 1 && latest.current.step?.press) return;
      event.preventDefault();
      latest.current.move(by);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, latest, dialog]);

  /** For the dialog's own close event. */
  return () => {
    if (open && stage.current?.layer.dropped()) latest.current.leave();
  };
}
