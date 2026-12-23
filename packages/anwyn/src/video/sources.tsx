import type { ReactElement } from "react";
import type { VideoProps } from "./types";

/** One file goes on the <video> itself, so that a failure is the film's own. */
export const sourceOf = (src: VideoProps["src"]): string | undefined => (typeof src === "string" ? src : undefined);

export const Sources = ({ src }: Pick<VideoProps, "src">): ReactElement | null =>
  typeof src === "string" ? null : (
    <>
      {src.map((source) => (
        <source key={source.src} src={source.src} type={source.type} />
      ))}
    </>
  );
