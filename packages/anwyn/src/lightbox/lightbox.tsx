import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useHydrated } from "../internal/hydrated";
import { useMergedRefs } from "../internal/ref";
import { Gallery } from "./gallery";
import type { LightboxLabels, LightboxProps } from "./types";
import { Viewer } from "./viewer";

const words: LightboxLabels = {
  viewer: "Photos",
  close: "Close",
  previous: "Previous photo",
  next: "Next photo",
  count: (at, total) => `${String(at)} of ${String(total)}`,
};

/** A gallery whose photos grow out of their places into the window, to be swiped, zoomed and put back. */
export function Lightbox({
  photos,
  columns = 3,
  children,
  open,
  defaultOpen = null,
  onOpenChange,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: LightboxProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const hydrated = useHydrated();
  const [own, setOwn] = useState(defaultOpen);
  const asked = open === undefined ? own : open;
  const index = asked !== null && asked >= 0 && asked < photos.length ? asked : null;
  // The last photo shown: it stays until the viewer has finished leaving.
  const [last, setLast] = useState<number | null>(index);
  if (index !== null && index !== last) setLast(index);
  const here = index ?? (last !== null && last < photos.length ? last : null);

  const change = (next: number | null): void => {
    setOwn(next);
    onOpenChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-lightbox", className)}
      data-anwyn-theme={theme}
      data-anwyn-own={children ? "" : undefined}
    >
      {children ? (
        photos.map((photo, i) => (
          <div key={i} className="anwyn-lightbox-slot" data-anwyn-thumb={i}>
            {children(photo, i, () => change(i))}
          </div>
        ))
      ) : (
        <div className="anwyn-lightbox-in">
          <Gallery photos={photos} columns={columns} show={change} />
        </div>
      )}
      {hydrated && here !== null ? (
        <Viewer
          root={root}
          photos={photos}
          index={here}
          open={index !== null}
          labels={{ ...words, ...labels }}
          theme={theme}
          show={change}
          close={() => change(null)}
          onGone={() => setLast(null)}
        />
      ) : null}
    </div>
  );
}
