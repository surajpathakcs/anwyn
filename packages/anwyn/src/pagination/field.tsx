// A small field to type a page in: the gap between two numbers, or the page itself where there's little room.
import { useRef, useState, type MouseEvent, type ReactElement } from "react";
import { Linked, type LinkWith } from "../internal/linked";
import { prefersReducedMotion } from "../internal/media";
import { selectOnPress } from "../internal/select-on-press";
import { srOnly } from "../internal/sr-only";
import { read } from "./pages";

interface FieldProps {
  className: string;
  label: string;
  pages: number;
  /** What it shows while nobody types in it. A gap shows dots. */
  page?: number;
  link: LinkWith;
  hrefOf?: (page: number) => string;
  /** A press on the link to that page. */
  onLink: (event: MouseEvent, page: number) => void;
  /** Called on Enter with the page typed. */
  onGo: (page: number, field: HTMLInputElement) => void;
}

export function Field({ className, label, pages, page, link: made, hrefOf, onLink, onGo }: FieldProps): ReactElement {
  const link = useRef<HTMLSpanElement>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const to = read(typed ?? "", pages);

  const enter = (field: HTMLInputElement): void => {
    if (to === null) {
      if (typed && !prefersReducedMotion())
        field.animate({ translate: ["0", "-3px", "2px", "-1px", "0"] }, { duration: 320, easing: "ease-out" });
      return;
    }
    // With addresses, the page typed is a link too, and is followed like the others.
    const real = link.current?.querySelector("a");
    onGo(to, field);
    if (real) real.click();
    setTyped(null);
  };

  return (
    <>
      <input
        className={className}
        type="text"
        inputMode="numeric"
        enterKeyHint="go"
        autoComplete="off"
        maxLength={String(pages).length + 1}
        aria-label={label}
        placeholder={page === undefined ? "···" : undefined}
        value={typed ?? page ?? ""}
        onPointerDown={(event) => selectOnPress(event.currentTarget)}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setTyped(event.currentTarget.value)}
        onBlur={() => setTyped(null)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") {
            // Not the form's it may be in.
            event.preventDefault();
            enter(event.currentTarget);
          } else if (event.key === "Escape" && typed !== null) {
            event.preventDefault();
            event.stopPropagation();
            setTyped(null);
          }
        }}
      />
      {hrefOf && to !== null ? (
        <span ref={link} style={srOnly} aria-hidden="true">
          <Linked with={made} href={hrefOf(to)} tabIndex={-1} onClick={(event: MouseEvent) => onLink(event, to)} />
        </span>
      ) : null}
    </>
  );
}
