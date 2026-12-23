import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { RememberBefore, type Before } from "./before";
import { createSkeleton, type SkeletonHandle } from "./engine";
import type { SkeletonProps } from "./types";

/**
 * Wrap your own component in it. While that loads, its words and pictures are quiet bars in their exact places; when it
 * arrives, each bar becomes the thing it stood for.
 */
export function Skeleton({
  loading,
  label = "Loading",
  delay = 0,
  theme = "auto",
  children,
  className,
  ref,
  ...rest
}: SkeletonProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const before = useRef<Before | null>(null);
  const engine = useRef<SkeletonHandle | null>(null);
  const wait = useLatest(delay);

  useIsoLayoutEffect(() => {
    if (!root.current || !content.current) return;
    const handle = createSkeleton(root.current, content.current);
    engine.current = handle;
    return () => handle.dispose();
  }, []);

  useIsoLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (loading) engine.current?.load(Math.max(0, wait.current), was);
    else engine.current?.arrive(was);
  }, [loading, wait]);

  // Example content may change while it waits, without changing its size.
  useIsoLayoutEffect(() => {
    engine.current?.redraw();
  }, [children]);

  return (
    <div
      {...rest}
      ref={useMergedRefs(root, ref)}
      className={cx("anwyn-skeleton", className)}
      data-anwyn-theme={theme}
      data-anwyn-loading={loading ? "" : undefined}
      data-anwyn-delayed={delay > 0 ? "" : undefined}
    >
      <RememberBefore loading={loading} content={content} before={before}>
        {/* Busy is said here and not on the root, where it would hold back the status below. */}
        <div
          ref={content}
          className="anwyn-skeleton-content"
          aria-busy={loading}
          inert={loading}
          aria-hidden={loading || undefined}
        >
          {children}
        </div>
      </RememberBefore>
      <span role="status" style={srOnly}>
        {loading ? label : ""}
      </span>
    </div>
  );
}
