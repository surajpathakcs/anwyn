import { useState, type CSSProperties, type ReactElement } from "react";
import type { LightboxPhoto } from "./types";

interface SlideProps {
  photo: LightboxPhoto;
  /** How many places from the one being shown. */
  away: number;
}

export function Slide({ photo, away }: SlideProps): ReactElement {
  // The larger file is asked for once the photo is looked at, and then stays.
  const [wanted, setWanted] = useState(false);
  if (away === 0 && !wanted) setWanted(true);
  return (
    <div
      className="anwyn-lightbox-slide"
      data-anwyn-current={away === 0 || undefined}
      aria-hidden={away !== 0 || undefined}
      style={{ "--anwyn-lightbox-away": away } as CSSProperties}
    >
      <div
        className="anwyn-lightbox-picture"
        style={{ "--anwyn-lightbox-ratio": photo.width / photo.height } as CSSProperties}
      >
        <img src={photo.src} alt={photo.alt} draggable={false} />
        {wanted && photo.full !== undefined ? (
          <img
            className="anwyn-lightbox-full"
            src={photo.full}
            alt=""
            draggable={false}
            onLoad={(event) => event.currentTarget.setAttribute("data-anwyn-ready", "")}
          />
        ) : null}
      </div>
    </div>
  );
}
