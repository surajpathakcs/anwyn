import { useState } from "react";

/**
 * What you were given, with the visitor's changes on top. They show at once, whether or not the page fetches its data
 * again afterwards, and when new data does arrive, that is what counts.
 */
export function useGiven<Value>(given: Value) {
  const key = JSON.stringify(given);
  const [state, setState] = useState({ key, value: given });
  if (state.key !== key) setState({ key, value: given });
  const change = (next: (value: Value) => Value): void => setState((now) => ({ ...now, value: next(now.value) }));
  return [state.value, change] as const;
}
