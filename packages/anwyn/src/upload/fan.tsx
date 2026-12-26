import type { ReactElement } from "react";

/** Three sheets that spread when files come near: photographs if that's all it takes, or else pages. */
export function Fan({ pictures }: { pictures: boolean }): ReactElement {
  const sheet = pictures ? (
    <svg viewBox="0 0 24 30" focusable="false">
      <circle cx="16.5" cy="9.5" r="2.25" />
      <path d="M3 24.5l6-8.500 4.500 5.500 2.500-3 5 6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 30" focusable="false">
      <path d="M6 9h12M6 14h12M6 19h7" />
    </svg>
  );
  return (
    <span className="anwyn-upload-fan" aria-hidden="true">
      <span>{sheet}</span>
      <span>{sheet}</span>
      <span>
        <svg viewBox="0 0 24 30" focusable="false">
          <path d="M12 20.500v-11M7.500 13.500 12 9l4.500 4.500" />
        </svg>
      </span>
    </span>
  );
}
