import { useEffect, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { tell } from "../internal/native-event";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Fan } from "./fan";
import { Tile } from "./tile";
import type { UploadLabels, UploadProps } from "./types";
import { useDrop, type Point } from "./use-drop";
import { useGlide } from "./use-glide";
import { useQueue, type Entry } from "./use-queue";

const words: UploadLabels = {
  choose: "Choose files",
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

/** Keeps the real input holding the same files, so that a form sends them. */
function carry(el: HTMLInputElement, entries: readonly Entry[]): void {
  if (!el.name || typeof DataTransfer === "undefined") return;
  const carried = new DataTransfer();
  for (const entry of entries) if (entry.status !== "refused") carried.items.add(entry.file);
  el.files = carried.files;
}

/** A sheet to drop files on. Each lands as a tile whose ring fills as it goes up, then closes round a tick. */
export function Upload({
  onUpload,
  label,
  hint,
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  onItemsChange,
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
  const text = { ...words, ...(multiple ? null : { choose: "Choose a file" }), ...labels };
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
  const { entries, add, remove, retry } = useQueue(
    { onUpload, onItemsChange, accept, maxSize, maxFiles, multiple },
    say,
  );
  const ids = entries.map((entry) => entry.id).join();
  const note = useGlide(list, from, ids);
  const take = (files: File[], point: Point | null): void => {
    from.current = point;
    note();
    const { taken, refused } = add(files);
    setSaid(
      [taken.length ? text.added(taken.length) : "", ...refused.map(({ file, why }) => `${file.name}: ${text[why]}`)]
        .filter(Boolean)
        .join(". "),
    );
  };
  const { over, handlers } = useDrop(root, accept, take);

  /** Set while the input is telling the form of files we put in it. */
  const telling = useRef(false);
  const pick = useLatest((el: HTMLInputElement): void => {
    const files = Array.from(el.files ?? []);
    // Emptied, so that choosing the same file again counts.
    el.value = "";
    if (files.length) take(files, null);
    else carry(el, entries);
  });
  // Listened to on the input itself, or the form would hear of a choice before we have taken it, or refused it.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const heard = (event: Event): void => {
      if (telling.current) return;
      if (el.name) event.stopPropagation();
      if (event.type === "change") pick.current(el);
    };
    el.addEventListener("input", heard);
    el.addEventListener("change", heard);
    return () => {
      el.removeEventListener("input", heard);
      el.removeEventListener("change", heard);
    };
  }, [pick]);

  // The form is told once the input holds what we do.
  const carried = entries.flatMap((entry) => (entry.status === "refused" ? [] : [entry.id])).join();
  const told = useRef(carried);
  useEffect(() => {
    const el = input.current;
    if (!el || !name) return;
    carry(el, entries);
    if (told.current === carried) return;
    told.current = carried;
    telling.current = true;
    tell(el, "input");
    tell(el, "change");
    telling.current = false;
  }, [entries, carried, name]);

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
    note();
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
        data-anwyn-field={name}
        accept={accept}
        multiple={multiple}
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-labelledby={`${id}-label`}
      />
      <label className="anwyn-upload-face" htmlFor={`${id}-input`}>
        <Fan pictures={accept?.split(",").every((kind) => kind.trim().startsWith("image/")) ?? false} />
        <span className="anwyn-upload-says">
          <span id={`${id}-label`} className="anwyn-upload-label">
            {label}
          </span>
          {hint ? (
            <span id={`${id}-hint`} className="anwyn-upload-hint">
              {hint}
            </span>
          ) : null}
        </span>
        <span className="anwyn-upload-choose" aria-hidden="true">
          {text.choose}
        </span>
      </label>
      <ul role="list" ref={list} className="anwyn-upload-list" aria-label={text.list}>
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
