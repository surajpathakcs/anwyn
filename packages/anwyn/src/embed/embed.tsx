import { useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useMergedRefs } from "../internal/ref";
import { readAddress, safeLink, theirPoster, watchUrl } from "./address";
import { Cinema } from "./cinema";
import { Film } from "./film";
import { ENGLISH } from "./labels";
import { Still } from "./still";
import type { EmbedProps } from "./types";
import { useEmbed } from "./use-embed";

/** A film from YouTube or Vimeo behind a still picture: nothing of theirs loads until it's pressed. */
export function Embed({
  src,
  title,
  poster,
  duration = 0,
  ratio,
  opens = "grow",
  start,
  params,
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: EmbedProps): ReactElement {
  const says = { ...ENGLISH, ...labels };
  const film = readAddress(src);
  const shape = ratio ?? (film?.tall ? "9 / 16" : "16 / 9");
  const picture = poster ?? (film ? theirPoster(film) : undefined);
  const inline = opens === "inline";
  const root = useRef<HTMLElement>(null);
  const still = useRef<HTMLButtonElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  const player = useEmbed({ src, film, start, params, inline, root, still });
  const bad = film === null;

  useEffect(() => {
    if (bad && src) warnOnce(`embed:${src}`, `Embed: not a YouTube or Vimeo address: ${JSON.stringify(src)}`);
  }, [bad, src]);

  const screen = film ? (
    <Film
      key={src}
      url={player.url}
      provider={film.provider}
      title={title}
      poster={picture}
      keeps={!inline}
      onHear={(heard) => player.hear(heard)}
    />
  ) : null;

  return (
    <figure
      {...rest}
      ref={merged}
      className={cx("anwyn-embed", className)}
      style={{ aspectRatio: shape, ...style }}
      data-anwyn-theme={theme}
      data-anwyn-state={film ? player.phase : "error"}
    >
      {!film ? (
        src ? (
          <a className="anwyn-embed-plain" href={safeLink(src)}>
            {says.watch(title)}
          </a>
        ) : null
      ) : (
        <>
          {inline && player.url ? (
            screen
          ) : (
            <Still
              ref={still}
              poster={picture}
              name={player.ended ? says.again(title) : says.open(title, duration > 0 ? says.spoken(duration) : "")}
              length={duration}
              ended={player.ended}
              onWarm={() => player.warm()}
              onOpen={() => player.play()}
            />
          )}
          {/* Takes the button's place on paper and without scripts. */}
          <a className="anwyn-embed-link" href={watchUrl(film)} aria-label={says.watch(title)} hidden>
            {picture ? <img src={picture} alt="" /> : says.watch(title)}
          </a>
          {!inline && player.phase !== "rest" ? (
            <Cinema
              phase={player.phase}
              title={title}
              closeLabel={says.close}
              theme={theme}
              ratio={shape}
              still={still}
              onClose={player.close}
              onGone={player.gone}
            >
              {screen}
            </Cinema>
          ) : null}
        </>
      )}
    </figure>
  );
}
