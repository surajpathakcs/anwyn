import { useState, type ReactElement } from "react";
import { siteOf } from "./numbers";
import type { Source } from "./types";

/** Gone if it can't be loaded, also when that was known before React took over. */
export function Picture({ src }: { src: string }): ReactElement | null {
  const [lost, setLost] = useState<string | null>(null);
  if (lost === src) return null;
  return (
    <img
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0 && img.currentSrc !== "") setLost(src);
      }}
      className="anwyn-sources-picture"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setLost(src)}
    />
  );
}

/** One source beside its number. Only spans: the text around it may be a paragraph. */
export function Card({ source, isShown }: { source: Source; isShown: boolean }): ReactElement {
  const { title, href, site = siteOf(href), text, picture } = source;
  return (
    <span className="anwyn-sources-card" inert={!isShown} data-anwyn-shown={isShown ? "" : undefined}>
      <span className="anwyn-sources-top">
        <span className="anwyn-sources-names">
          {site !== undefined && <span className="anwyn-sources-site">{site}</span>}
          {href === undefined ? (
            <span className="anwyn-sources-title">{title}</span>
          ) : (
            <a className="anwyn-sources-title" href={href} target="_blank" rel="noopener noreferrer">
              {title}
            </a>
          )}
        </span>
        {picture !== undefined && picture !== "" && <Picture src={picture} />}
      </span>
      {text !== undefined && text !== "" && <q className="anwyn-sources-quote">{text}</q>}
    </span>
  );
}
