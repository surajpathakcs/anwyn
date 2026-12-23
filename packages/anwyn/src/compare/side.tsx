import { isValidElement, type ReactElement, type ReactNode } from "react";
import type { ComparePicture } from "./types";

const isPicture = (content: ComparePicture | ReactNode): content is ComparePicture =>
  typeof content === "object" && content !== null && !isValidElement(content) && "src" in content;

export function Side({
  content,
  side,
  onError,
}: {
  content: ComparePicture | ReactNode;
  side: "before" | "after";
  onError: () => void;
}): ReactElement {
  return (
    <div className={`anwyn-compare-side anwyn-compare-${side}`}>
      {isPicture(content) ? (
        <img
          className="anwyn-compare-picture"
          src={content.src}
          alt={content.alt}
          draggable={false}
          onError={onError}
        />
      ) : (
        content
      )}
    </div>
  );
}
