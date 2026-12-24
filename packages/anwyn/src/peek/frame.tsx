// The floating picture: a fixed frame in the top layer, with every picture in one strip.
import type { CSSProperties, ReactElement, RefObject } from "react";
import { Picture } from "./picture";
import type { Slide } from "./shape";

export function Frame({
  frame,
  card,
  slides,
  shown,
  folded,
  filled,
  sizes,
  onFail,
}: {
  frame: RefObject<HTMLDivElement | null>;
  card: RefObject<HTMLDivElement | null>;
  slides: readonly Slide[];
  shown: Slide | undefined;
  folded: boolean;
  filled: boolean;
  sizes: string;
  onFail: (src: string) => void;
}): ReactElement {
  return (
    <div
      ref={frame}
      className="anwyn-peek-frame"
      popover="manual"
      aria-hidden="true"
      inert
      data-anwyn-folded={folded ? "" : undefined}
    >
      <div
        ref={card}
        className="anwyn-peek-card"
        style={{ "--anwyn-peek-shape": shown?.shape ?? 0, "--anwyn-peek-before": shown?.before ?? 0 } as CSSProperties}
      >
        <div className="anwyn-peek-strip">
          {filled &&
            slides.map(({ item, shape }) => (
              <div key={item.id} className="anwyn-peek-slide" style={{ "--anwyn-peek-own": shape } as CSSProperties}>
                {item.image ? <Picture image={item.image} sizes={sizes} onFail={onFail} /> : item.media}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
