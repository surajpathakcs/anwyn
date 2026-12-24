// One picture on its quiet bed, showing once it has loaded.
import type { ReactElement } from "react";
import type { PeekImage } from "./types";

const loaded = (img: HTMLImageElement): void => {
  img.dataset.anwynLoaded = "";
};
/** One already in the cache may never say it has loaded. */
const cached = (img: HTMLImageElement | null): void => {
  if (img?.complete && img.naturalWidth > 0) loaded(img);
};

export function Picture({
  image,
  sizes,
  onFail,
}: {
  image: PeekImage;
  sizes: string;
  onFail: (src: string) => void;
}): ReactElement {
  return (
    <img
      key={image.src}
      ref={cached}
      src={image.src}
      srcSet={image.srcSet}
      sizes={image.srcSet ? (image.sizes ?? sizes) : undefined}
      width={image.width}
      height={image.height}
      alt=""
      draggable={false}
      decoding="async"
      onLoad={(event) => loaded(event.currentTarget)}
      onError={() => onFail(image.src)}
    />
  );
}
