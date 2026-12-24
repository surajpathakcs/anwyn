import type { CSSProperties, ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMediaQuery } from "../internal/media";
import { srOnly } from "../internal/sr-only";
import { Chips } from "./chips";
import { words } from "./labels";
import { Tile } from "./tile";
import type { GalleryProps } from "./types";
import { useGallery } from "./use-gallery";

/** A wall of photos in their own shapes. Choose a kind, and the wall rearranges itself. */
export function Gallery({
  photos,
  layout = "rows",
  size = 260,
  gap = 12,
  filters,
  tag,
  defaultTag = "",
  onTagChange,
  onSelect,
  renderPhoto,
  labels,
  theme = "auto",
  className,
  style,
  ...rest
}: GalleryProps): ReactElement {
  const id = useDomId("anwyn-gallery");
  const say = { ...words, ...labels };
  const touch = useMediaQuery("(pointer: coarse)");
  // With nothing to press, a finger has no way to call a caption up, so it stays under its photo.
  const below = touch && !onSelect;
  const { wall, gauge, ...state } = useGallery({ photos, layout, size, gap, below, tag, defaultTag, onTagChange });
  const { kinds, chosen, shown } = state;

  return (
    <div
      {...rest}
      className={cx("anwyn-gallery", className)}
      data-anwyn-theme={theme}
      data-anwyn-layout={layout}
      data-anwyn-below={below ? "" : undefined}
      style={
        {
          "--anwyn-gallery-size": `${String(size)}px`,
          "--anwyn-gallery-gap": `${String(gap)}px`,
          ...style,
        } as CSSProperties
      }
    >
      {(filters ?? kinds.length > 0) && photos.length ? (
        <Chips
          kinds={kinds}
          total={photos.length}
          chosen={chosen}
          all={say.all}
          name={say.filter}
          choose={state.choose}
        />
      ) : null}
      <div ref={gauge} className="anwyn-gallery-gauge" />
      <div ref={wall} className="anwyn-gallery-wall" onKeyDown={onSelect ? state.onKeyDown : undefined}>
        {photos.map((photo, i) => (
          <Tile
            key={photo.id}
            photo={photo}
            captionId={`${id}-${String(i)}`}
            off={!shown.includes(photo)}
            eager={i < 3}
            size={size}
            open={onSelect ? say.open(photo.alt) : undefined}
            stop={photo.id === state.stop}
            renderPhoto={renderPhoto}
            onSelect={() => onSelect?.(photo, i)}
            onFocus={() => state.onFocus(photo.id)}
          />
        ))}
      </div>
      <div role="status" style={srOnly}>
        {state.changed ? say.photos(shown.length) : ""}
      </div>
    </div>
  );
}
