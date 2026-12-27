"use client";

import type { ReactElement } from "react";
import { Video } from "anwyn/video";
import "anwyn/video.css";

const film = { src: "/samples/film.mp4", poster: "/samples/film.jpg", duration: 33 };

export const FilmDemo = (): ReactElement => (
  <Video
    {...film}
    className="mt-10"
    title="Four landscapes"
    chapters={[
      { at: 0, title: "The fjord" },
      { at: 8, title: "The road" },
      { at: 16, title: "The river" },
      { at: 24, title: "The peaks" },
    ]}
    captions={[{ src: "/samples/film.en.vtt", lang: "en", label: "English" }]}
  />
);

export const InlineDemo = (): ReactElement => (
  <Video
    {...film}
    className="mt-6"
    title="Four landscapes, in place"
    opens="inline"
    captions={[{ src: "/samples/film.en.vtt", lang: "en", label: "English" }]}
  />
);

export const TallDemo = (): ReactElement => (
  <Video
    className="mx-auto mt-6 max-w-64"
    src="/samples/film-tall.mp4"
    poster="/samples/film-tall.jpg"
    title="The waterfall"
    duration={12}
    ratio="9 / 16"
  />
);
