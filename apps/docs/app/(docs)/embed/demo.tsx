"use client";

import type { ReactElement } from "react";
import { Embed } from "anwyn/embed";
import "anwyn/embed.css";

/** Blender's open films, free to share. The pictures are our own photographs, not frames from them. */
export const FilmDemo = (): ReactElement => (
  <div className="mt-10 grid items-start gap-6 sm:grid-cols-2">
    <Embed
      src="https://www.youtube.com/watch?v=aqz-KE-bpKQ"
      title="Big Buck Bunny"
      poster="/samples/p1018.jpg"
      duration={635}
    />
    <Embed
      src="https://youtu.be/eRsGyueVLvQ"
      title="Sintel"
      poster="/samples/p1043.jpg"
      duration={888}
      opens="inline"
    />
  </div>
);
