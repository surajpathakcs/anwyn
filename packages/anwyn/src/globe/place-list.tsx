import type { ReactElement, Ref } from "react";
import { srOnly } from "../internal/sr-only";
import type { GlobeLight, GlobePlace } from "./types";

interface PlaceListProps {
  ref: Ref<HTMLUListElement>;
  places: readonly GlobePlace[];
  chosen: number;
  /** Null until the page knows what time it is, and with even light. */
  lights: readonly GlobeLight[] | null;
  word: (light: GlobeLight) => string;
  onPress: (place: number) => void;
}

/** The places by name: the way to them for keys, screen readers, and those behind the world. */
export function PlaceList({ ref, places, chosen, lights, word, onPress }: PlaceListProps): ReactElement {
  return (
    <ul role="list" ref={ref} className="anwyn-globe-list">
      {places.map((place, i) => {
        const light = lights?.[i];
        return (
          <li key={place.id}>
            <button type="button" aria-pressed={i === chosen} data-anwyn-light={light} onClick={() => onPress(i)}>
              {place.label}
              {light && <span style={srOnly}>, {word(light)}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The routes in words, for whoever can't see them. */
export function Routes({ lines }: { lines: readonly string[] }): ReactElement {
  return (
    <ul style={srOnly}>
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  );
}
