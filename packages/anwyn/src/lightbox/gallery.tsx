import type { CSSProperties, ReactElement } from "react";
import { justify } from "./rows";
import type { LightboxPhoto } from "./types";

interface GalleryProps {
  photos: readonly LightboxPhoto[];
  columns: number;
  show: (index: number) => void;
}

/** Justified rows: every photo whole, every row the full width. */
export function Gallery({ photos, columns, show }: GalleryProps): ReactElement {
  const ratios = photos.map((photo) => photo.width / photo.height);
  const rows = justify(ratios, columns);
  // Too few to fill one row: leave the rest of it empty, so they aren't blown up.
  const short = photos.length < columns ? columns - photos.length : 0;
  return (
    <div className="anwyn-lightbox-rows">
      {rows.map((row) => (
        <div key={row[0]} className="anwyn-lightbox-row">
          {row.map((i) => (
            <div
              key={i}
              className="anwyn-lightbox-cell"
              style={{ "--anwyn-lightbox-ratio": ratios[i] } as CSSProperties}
            >
              <button
                type="button"
                className="anwyn-lightbox-thumb"
                data-anwyn-thumb={i}
                aria-haspopup="dialog"
                onClick={() => show(i)}
              >
                <img
                  src={photos[i].src}
                  alt={photos[i].alt}
                  width={photos[i].width}
                  height={photos[i].height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </button>
            </div>
          ))}
          {short > 0 ? <div style={{ flex: `${String(short * ratios[0] * 100)} 1 0` }} /> : null}
        </div>
      ))}
    </div>
  );
}
