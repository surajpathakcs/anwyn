import { useEffect, useRef, type ReactElement } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { AccordionItem } from "./types";

interface RowProps {
  item: AccordionItem;
  id: string;
  open: boolean;
  level: 2 | 3 | 4 | 5;
  onPress: (title: HTMLButtonElement) => void;
  /** The browser's find on page wants this row open. */
  onFound: () => void;
}

/** One title and what it opens to. */
export function Row({ item, id, open, level, onPress, onFound }: RowProps): ReactElement {
  const panel = useRef<HTMLDivElement>(null);
  const found = useLatest(onFound);
  const Heading = `h${level}` as const;

  // React writes hidden="" whatever it's given, so "until-found" is ours to write. After every render: React, or the
  // browser finding something, may have changed it.
  useIsoLayoutEffect(() => {
    if (open) panel.current?.removeAttribute("hidden");
    else panel.current?.setAttribute("hidden", "until-found");
  });
  useEffect(() => {
    const el = panel.current;
    const onMatch = (): void => found.current();
    el?.addEventListener("beforematch", onMatch);
    return () => el?.removeEventListener("beforematch", onMatch);
  }, [found]);

  return (
    <div className="anwyn-accordion-item" data-open={open || undefined}>
      <Heading className="anwyn-accordion-heading">
        <button
          type="button"
          id={`${id}-title`}
          className="anwyn-accordion-title"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          disabled={item.disabled}
          onClick={(event) => onPress(event.currentTarget)}
        >
          <span>{item.title}</span>
          <svg className="anwyn-accordion-sign" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" />
            <path d="M3 8h10" />
          </svg>
        </button>
      </Heading>
      <div className="anwyn-accordion-fold">
        <div ref={panel} id={`${id}-panel`} role="region" aria-labelledby={`${id}-title`} hidden={!open}>
          <div className="anwyn-accordion-words">{item.content}</div>
        </div>
      </div>
    </div>
  );
}
