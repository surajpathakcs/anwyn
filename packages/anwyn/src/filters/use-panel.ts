// Where the list stands, what closes it, and where the focus goes with it. A sheet from below on a narrow screen.
import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import { watchOutside } from "../internal/outside";
import type { Box } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { refuse } from "../internal/refuse";
import { lockScroll } from "../internal/scroll-lock";
import { rowAfter, useSideList } from "../internal/use-side-list";
import type { Builder } from "./use-builder";

export interface PanelParts {
  shell: RefObject<HTMLDivElement | null>;
  paper: RefObject<HTMLDivElement | null>;
  input: RefObject<HTMLInputElement | null>;
}

interface Options extends PanelParts {
  builder: Builder;
  root: RefObject<HTMLElement | null>;
  isSheet: boolean;
  /** What it was opened by, or stands beside: the filter being written, if that's in the row. */
  spot: () => HTMLElement | null;
  opener: () => HTMLElement | null;
  /** Gives the focus back. */
  onBack: () => void;
}

const STOPS = 'button:not([tabindex="-1"]), input';

export function usePanel({ builder, root, shell, paper, input, isSheet, spot, opener, onBack }: Options) {
  const { isOpen, draft, field, rows, active } = builder;
  const latest = useLatest({ builder, opener, onBack });
  const place = useRef<Box | null>(null);

  const phase = useSideList({
    isOpen,
    panel: shell,
    field: root,
    spot: () => {
      const box = spot()?.getBoundingClientRect();
      if (box) place.current = box;
      return place.current;
    },
    onAway: () => {
      if (!isSheet) builder.close();
    },
  });

  const turn = draft?.turn ?? 0;
  const step = draft?.step;
  const kind = step === "value" ? field?.kind : undefined;
  useIsoLayoutEffect(() => {
    if (!isOpen) return;
    if (kind === "date") {
      paper.current?.querySelector<HTMLElement>('.anwyn-filters-day[tabindex="0"]')?.focus({ preventScroll: true });
      return;
    }
    const line = input.current;
    // A finger isn't asking for the keyboard, which would cover half of the list.
    const isTyped = kind === "text" || kind === "number";
    if (line && (isTyped || !window.matchMedia("(pointer: coarse)").matches)) {
      line.focus({ preventScroll: true });
      if (turn > 0 || isTyped) line.select();
      else line.setSelectionRange(line.value.length, line.value.length);
    } else paper.current?.focus({ preventScroll: true });
  }, [isOpen, turn, step, kind, input, paper]);

  // Closed by a choice or a key, the focus is still in here. Closed by a press elsewhere, it goes there after this.
  useIsoLayoutEffect(() => {
    if (!isOpen && shell.current?.contains(document.activeElement)) latest.current.onBack();
  }, [isOpen, shell, latest]);

  useEffect(() => {
    if (!isOpen) return;
    if (isSheet) return lockScroll();
    return watchOutside({
      inside: () => [shell.current, latest.current.opener()],
      onLeave: () => latest.current.builder.close(),
      onEscape: (event) => {
        event.preventDefault();
        latest.current.builder.close();
      },
    });
  }, [isOpen, isSheet, shell, latest]);

  // A phone's keyboard covers the bottom of the page, where the sheet stands.
  useEffect(() => {
    const view = window.visualViewport;
    if (!isOpen || !isSheet || !view) return;
    const lay = (): void => {
      const covered = view.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - view.height - view.offsetTop);
      shell.current?.style.setProperty("--anwyn-filters-covered", `${covered}px`);
    };
    lay();
    view.addEventListener("resize", lay);
    view.addEventListener("scroll", lay);
    return () => {
      view.removeEventListener("resize", lay);
      view.removeEventListener("scroll", lay);
    };
  }, [isOpen, isSheet, shell]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const { key, target, currentTarget } = event;
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    const isInLine = target === input.current || target === paper.current;
    if (key === "Escape") builder.close();
    else if (key === "Tab") {
      const stops = [...currentTarget.querySelectorAll<HTMLElement>(STOPS)];
      const at = stops.indexOf(target as HTMLElement);
      const next = at + (event.shiftKey ? -1 : 1);
      const isPast = next < 0 || next >= stops.length;
      if (!isPast) return;
      if (isSheet) stops.at(next < 0 ? -1 : 0)?.focus();
      else {
        // On from the word it was opened by, as if the list had never been there.
        onBack();
        builder.close();
        if (!event.shiftKey) return;
      }
    } else if (!isInLine || event.ctrlKey || event.metaKey || event.altKey) return;
    else if (key === "Enter") {
      const row = rows.at(active);
      if (event.repeat) event.preventDefault();
      else if (row && active >= 0) row.act();
      else refuse(input.current?.parentElement ?? null);
    } else if (key === "Backspace" && draft?.text === "" && !event.repeat && builder.back()) {
      // Gone back a step.
    } else {
      const to = event.shiftKey ? null : rowAfter(key, active, rows.length);
      if (to === null) return;
      builder.point(rows[to].id);
    }
    event.preventDefault();
    // A dialog around it stays open.
    event.stopPropagation();
  };

  return { phase, onKeyDown };
}
