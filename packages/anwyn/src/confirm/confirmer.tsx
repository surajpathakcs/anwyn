import { useEffect, useState, useSyncExternalStore, type ReactElement } from "react";
import { useLastPress } from "../internal/use-last-press";
import { Panel } from "./panel";
import { store } from "./store";
import type { ConfirmerProps } from "./types";

const NONE: readonly never[] = [];

/** Puts the questions that `confirm` asks. Put one in the page, near the root. */
export function Confirmer(props: ConfirmerProps): ReactElement[] {
  const [asker] = useState(() => ({}));
  const lastPress = useLastPress();
  useEffect(() => store.hold(asker), [asker]);
  const requests = useSyncExternalStore(
    store.subscribe,
    () => store.shown(asker),
    () => NONE,
  );
  // All of them stay mounted: the one underneath is still at work.
  return requests.map((request) => <Panel key={request.id} {...props} request={request} lastPress={lastPress} />);
}
