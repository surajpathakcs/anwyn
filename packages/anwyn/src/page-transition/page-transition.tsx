import { useRef, type MouseEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Cover } from "./cover";
import { visitFrom } from "./link";
import type { PageTransitionProps } from "./types";
import { useVisit } from "./use-visit";

/**
 * Put it round your site once, and every link between its pages gets a transition. Your links stay as they are. Without
 * browser support, or with reduced motion, pages simply change.
 */
export function PageTransition({
  path,
  navigate,
  kind = "rise",
  logo,
  className,
  onClickCapture,
  children,
  ...rest
}: PageTransitionProps): ReactElement {
  const cover = useRef<HTMLDivElement>(null);
  const { covering, visit } = useVisit(path, navigate, cover);

  // On the way down, before the router's own link hears the click and goes there at once.
  const intercept = (event: MouseEvent<HTMLDivElement>): void => {
    onClickCapture?.(event);
    const found = visitFrom(event, window.location);
    if (!found) return;
    event.preventDefault();
    if (!covering) void visit(found, found.kind ?? kind);
  };

  return (
    <div {...rest} className={cx("anwyn-page", className)} onClickCapture={intercept}>
      {children}
      {covering ? <Cover ref={cover} {...covering} logo={logo} /> : null}
    </div>
  );
}
