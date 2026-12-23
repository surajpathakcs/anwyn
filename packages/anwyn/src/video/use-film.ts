import { useState, useSyncExternalStore } from "react";
import { createFilm, type Film, type FilmState } from "./film";

export function useFilm(): [Film, FilmState] {
  const [film] = useState(createFilm);
  return [film, useSyncExternalStore(film.subscribe, film.get, film.get)];
}
