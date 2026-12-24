// One photo on the wall: its bed, the picture, and its words.
import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type SyntheticEvent } from "react";
import type { GalleryPhoto, GalleryProps } from "./types";

interface TileProps {
  photo: GalleryPhoto;
  captionId: string;
  off: boolean;
  eager: boolean;
  /** The row height aimed at, for choosing from srcSet. */
  size: number;
  /** The button's name. Without it the photo is only a picture. */
  open: string | undefined;
  stop: boolean;
  renderPhoto: GalleryProps["renderPhoto"];
  onSelect: () => void;
  onFocus: () => void;
}

const fill: CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };

export function Tile(props: TileProps): ReactElement {
  const { photo, captionId, off, eager, size, open, stop, renderPhoto, onSelect, onFocus } = props;
  const frame = useRef<HTMLElement | null>(null);
  // "shown" until the script finds a picture still on its way, so the server's photos are never hidden.
  const [state, setState] = useState<"shown" | "waiting" | "ready" | "failed">("shown");

  const arrive = (img: HTMLImageElement): void => {
    img.decode().then(
      () => setState("ready"),
      () => setState(img.naturalWidth ? "ready" : "failed"),
    );
  };
  useEffect(() => {
    const img = frame.current?.querySelector("img");
    if (!img) return;
    if (!img.complete) setState("waiting");
    // It may have failed before React was there to hear it.
    else if (!img.naturalWidth) img.decode().catch(() => setState("failed"));
  }, [photo.src]);

  const picture = (
    <>
      {renderPhoto ? (
        renderPhoto(photo, { className: "anwyn-gallery-img", style: fill })
      ) : (
        <img
          className="anwyn-gallery-img"
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={photo.srcSet ? `${String(Math.round((size * photo.width) / photo.height))}px` : undefined}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
        />
      )}
      {state === "failed" ? (
        <span className="anwyn-gallery-alt" aria-hidden="true">
          {photo.alt}
        </span>
      ) : null}
    </>
  );
  const shared = {
    className: "anwyn-gallery-frame",
    "data-anwyn-state": state,
    onLoad: (event: SyntheticEvent) => arrive(event.target as HTMLImageElement),
    onError: () => setState("failed"),
    ref: (node: HTMLElement | null) => {
      frame.current = node;
    },
  };
  const captioned = photo.caption !== undefined && photo.caption !== null;
  const ratio = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;

  return (
    <figure
      className="anwyn-gallery-tile"
      data-anwyn-ratio={ratio}
      data-anwyn-off={off ? "" : undefined}
      aria-hidden={off || undefined}
      inert={off}
      style={{ "--anwyn-gallery-ratio": ratio } as CSSProperties}
    >
      {open === undefined ? (
        <div {...shared}>{picture}</div>
      ) : (
        <button
          {...shared}
          type="button"
          aria-label={open}
          aria-describedby={captioned ? captionId : undefined}
          tabIndex={stop ? 0 : -1}
          onClick={onSelect}
          onFocus={onFocus}
        >
          {picture}
        </button>
      )}
      {captioned ? (
        <figcaption id={captionId}>
          <span>{photo.caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
