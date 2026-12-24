import { useState, type ReactElement } from "react";
import { useLastPress } from "../internal/use-last-press";
import { Panel } from "./panel";
import type { TourProps } from "./types";

/** Shows someone round your app, a step at a time, with one light that moves through the page. */
export function Tour(props: TourProps): ReactElement | null {
  const lastPress = useLastPress();
  const wanted = props.open && props.steps.length > 0;
  // It stays until the light has gone.
  const [here, setHere] = useState(wanted);
  if (wanted && !here) setHere(true);

  if (!here) return null;
  return <Panel {...props} open={wanted} lastPress={lastPress} onGone={() => setHere(false)} />;
}
