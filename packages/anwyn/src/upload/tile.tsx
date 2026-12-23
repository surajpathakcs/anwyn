import { useEffect, useRef, type ReactElement } from "react";
import { extensionOf, formatSize, splitName } from "./size";
import type { UploadLabels } from "./types";
import type { Entry } from "./use-queue";

const pictures = /^image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)$/;

function Preview({ file }: { file: File }): ReactElement {
  const image = useRef<HTMLImageElement>(null);
  const picture = pictures.test(file.type);
  useEffect(() => {
    const el = image.current;
    if (!el || !("createObjectURL" in URL)) return;
    const url = URL.createObjectURL(file);
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  if (picture) return <img ref={image} className="anwyn-upload-picture" alt="" draggable={false} />;
  return <span className="anwyn-upload-paper">{extensionOf(file.name).slice(0, 4)}</span>;
}

interface TileProps {
  entry: Entry;
  labels: UploadLabels;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}

export function Tile({ entry, labels, onRemove, onRetry }: TileProps): ReactElement {
  const { id, file, status } = entry;
  const [head, tail] = splitName(file.name);
  const busy = status === "waiting" || status === "uploading";
  const action = busy ? labels.cancel : labels.remove;
  const state = entry.status === "refused" ? labels[entry.why] : labels[entry.status];
  const done = entry.status === "refused" ? 0 : entry.progress;

  return (
    <li className="anwyn-upload-tile" data-id={id} data-status={status}>
      <span className="anwyn-upload-preview" aria-hidden="true">
        <Preview file={file} />
      </span>
      <span className="anwyn-upload-words">
        <span className="anwyn-upload-name" title={file.name} dir="auto">
          <span>{head}</span>
          <span>{tail}</span>
        </span>
        <span className="anwyn-upload-state">
          {status === "uploading"
            ? `${String(Math.round(done * 100))}% of ${formatSize(file.size)}`
            : `${formatSize(file.size)} · ${state}`}
        </span>
      </span>
      <svg className="anwyn-upload-ring" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className="anwyn-upload-track" cx="18" cy="18" r="15" />
        <circle className="anwyn-upload-arc" cx="18" cy="18" r="15" pathLength="1" strokeDashoffset={1 - done} />
        <path className="anwyn-upload-tick" d="M12.6 18.4 16.4 22 23.6 14.4" pathLength="1" />
        <path className="anwyn-upload-bang" d="M18 12.5V19.5M18 23.3V23.4" />
      </svg>
      {status === "failed" ? (
        <button
          type="button"
          className="anwyn-upload-retry"
          aria-label={`${labels.retry}: ${file.name}`}
          onClick={(event) => {
            // The button is about to go; the tile's other one stays.
            (event.currentTarget.nextElementSibling as HTMLElement).focus({ preventScroll: true });
            onRetry(id);
          }}
        >
          {labels.retry}
        </button>
      ) : null}
      <button
        type="button"
        className="anwyn-upload-remove"
        aria-label={`${action}: ${file.name}`}
        onClick={() => onRemove(id)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" />
        </svg>
      </button>
    </li>
  );
}
