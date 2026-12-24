import { useEffect, useId, useRef, type DragEvent, type ReactElement } from "react";
import type { Picture } from "./controls";
import { ring, Row } from "./row";

const release = (src: string): void => {
  if (src.startsWith("blob:")) URL.revokeObjectURL(src);
};

const thumb = "block h-9 w-12 rounded-lg object-cover";
const chosen = "rounded-[0.65rem] border-2 border-transparent";

/** Thumbnails of the sample photographs, and one of the visitor's own, chosen or dropped. It never leaves the browser. */
export function PictureField({
  label,
  control,
  value,
  onChange,
}: {
  label: string;
  control: Picture;
  value: string;
  onChange: (value: string) => void;
}): ReactElement {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  const change = useRef(onChange);
  const own = value.startsWith("blob:");

  // A picture that was replaced is let go.
  useEffect(() => {
    if (latest.current !== value) release(latest.current);
    latest.current = value;
  }, [value]);

  // So is one still shown when the page is left. A page kept in memory comes back with the first sample.
  useEffect(
    () => () => {
      if (!latest.current.startsWith("blob:")) return;
      release(latest.current);
      change.current(control.default);
    },
    [control.default],
  );

  const take = (files: FileList | null): void => {
    const image = files?.[0];
    if (image?.type.startsWith("image/")) onChange(URL.createObjectURL(image));
  };
  const over = (event: DragEvent): void => {
    if (event.dataTransfer.types.includes("Files")) event.preventDefault();
  };

  return (
    <div
      className="sm:col-span-2"
      onDragOver={over}
      onDrop={(event) => {
        over(event);
        take(event.dataTransfer.files);
      }}
    >
      <Row labelId={id} label={label} stacks>
        <div className="flex flex-wrap items-center gap-1 sm:justify-end">
          <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1">
            {control.options.map(({ src, alt }) => (
              <label
                key={src}
                className={`${chosen} cursor-pointer has-checked:border-foreground has-focus-visible:outline-2`}
              >
                <input
                  type="radio"
                  name={id}
                  checked={src === value}
                  onChange={() => onChange(src)}
                  aria-label={alt}
                  className="sr-only"
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- a small thumbnail of a sample */}
                <img src={src} alt="" className={thumb} />
              </label>
            ))}
          </div>
          {own ? (
            <span className={`${chosen} border-foreground`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a blob: address, which next/image can't load */}
              <img src={value} alt="Your own photo, chosen" className={thumb} />
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => file.current?.click()}
            className={`min-h-11 rounded-full bg-foreground/[0.06] px-3.5 text-sm ${ring}`}
          >
            Your own
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              take(event.target.files);
              // The same file can be chosen again after a sample.
              event.target.value = "";
            }}
          />
        </div>
      </Row>
      <p className="mt-1 text-xs text-muted sm:text-right">
        Choose or drop a photo. It stays in your browser and is never uploaded.
      </p>
    </div>
  );
}
