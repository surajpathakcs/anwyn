import { useEffect, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Tile } from "./tile";
import type { UploadLabels, UploadProps } from "./types";
import { useDrop, type Point } from "./use-drop";
import { useGlide } from "./use-glide";
import { useQueue, type Entry } from "./use-queue";

const words: UploadLabels = {
  list: "Files",
  waiting: "Waiting",
  uploading: "Uploading",
  done: "Uploaded",
  failed: "Didn’t upload",
  retry: "Try again",
  cancel: "Cancel",
  remove: "Remove",
  type: "Not a kind we take",
  size: "Too large",
  count: "Too many files",
  added: (count) => (count === 1 ? "1 file added" : `${count} files added`),
};

/** A sheet to drop files on. Each lands as a tile whose ring fills as it goes up, then closes round a tick. */
export function Upload({
  onUpload,
  label,
  hint,
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  onChange,
  name,
  labels,
  theme = "auto",
  className,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ref,
  ...rest
}: UploadProps): ReactElement {
  const text = { ...words, ...labels };
  const id = useDomId("anwyn-upload");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<Point | null>(null);
  const gone = useRef<number | null>(null);
  const [said, setSaid] = useState("");

  const say = (entry: Entry): void => {
    if (entry.status !== "refused") setSaid(`${entry.file.name}: ${text[entry.status]}`);
  };
  const { entries, add, remove, retry } = useQueue({ onUpload, onChange, accept, maxSize, maxFiles, multiple }, say);
  const take = (files: File[], point: Point | null): void => {
    from.current = point;
    const { taken, refused } = add(files);
    setSaid(
      [taken.length ? text.added(taken.length) : "", ...refused.map(({ file, why }) => `${file.name}: ${text[why]}`)]
        .filter(Boolean)
        .join(". "),
    );
  };
  const { over, handlers } = useDrop(root, accept, take);
  const ids = entries.map((entry) => entry.id).join();
  useGlide(list, from, ids);

  // Keep the real input holding the same files, so that a form sends them.
  useEffect(() => {
    const el = input.current;
    if (!el || !name || typeof DataTransfer === "undefined") return;
    const carried = new DataTransfer();
    for (const entry of entries) if (entry.status !== "refused") carried.items.add(entry.file);
    el.files = carried.files;
  }, [entries, name]);

  // After a removal the focus goes to the tile that moved into its place, or back to the input.
  useEffect(() => {
    const at = gone.current;
    if (at === null) return;
    gone.current = null;
    const buttons = list.current?.querySelectorAll<HTMLElement>(".anwyn-upload-remove");
    const next = buttons?.[Math.min(at, buttons.length - 1)] ?? input.current;
    next?.focus({ preventScroll: true });
  }, [ids]);

  const drop = (gonner: string): void => {
    gone.current = entries.findIndex((entry) => entry.id === gonner);
    from.current = null;
    remove(gonner);
  };

  const again = (failed: string): void => {
    // Emptied, so that failing a second time is read out too.
    setSaid("");
    retry(failed);
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-upload", className)}
      data-anwyn-theme={theme}
      data-over={over ?? undefined}
      onPointerDownCapture={(event) => {
        event.currentTarget.dataset.anwynPointed = "";
        rest.onPointerDownCapture?.(event);
      }}
      onKeyDownCapture={(event) => {
        delete event.currentTarget.dataset.anwynPointed;
        rest.onKeyDownCapture?.(event);
      }}
      onDragEnter={(event) => {
        onDragEnter?.(event);
        if (!event.defaultPrevented) handlers.onDragEnter(event);
      }}
      onDragOver={(event) => {
        onDragOver?.(event);
        if (!event.defaultPrevented) handlers.onDragOver(event);
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event);
        if (!event.defaultPrevented) handlers.onDragLeave(event);
      }}
      onDrop={(event) => {
        onDrop?.(event);
        if (!event.defaultPrevented) handlers.onDrop(event);
      }}
    >
      <input
        ref={input}
        id={`${id}-input`}
        className="anwyn-upload-input"
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-labelledby={`${id}-label`}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          // Emptied, so that choosing the same file again counts.
          event.currentTarget.value = "";
          if (files.length) take(files, null);
        }}
      />
      <label className="anwyn-upload-face" htmlFor={`${id}-input`}>
        <span className="anwyn-upload-fan" aria-hidden="true">
          <span />
          <span />
          <span>
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M12 18V6M7 11l5-5 5 5" />
            </svg>
          </span>
        </span>
        <span id={`${id}-label`} className="anwyn-upload-label">
          {label}
        </span>
        {hint ? (
          <span id={`${id}-hint`} className="anwyn-upload-hint">
            {hint}
          </span>
        ) : null}
      </label>
      <ul ref={list} className="anwyn-upload-list" aria-label={text.list}>
        {entries.map((entry) => (
          <Tile key={entry.id} entry={entry} labels={text} onRemove={drop} onRetry={again} />
        ))}
      </ul>
      <div role="status" style={srOnly}>
        {said}
      </div>
    </div>
  );
}
