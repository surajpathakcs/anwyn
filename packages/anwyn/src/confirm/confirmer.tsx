import { useEffect, useState, useSyncExternalStore, type ReactElement } from "react";
import { useLastPress } from "../internal/use-last-press";
import { Panel } from "./panel";
import { store } from "./store";
import type { ConfirmerProps } from "./types";

/** Puts the questions that `confirm` asks. Put one in the page, near the root. */
export function Confirmer(props: ConfirmerProps): ReactElement | null {
  const [asker] = useState(() => ({}));
  const lastPress = useLastPress();
  useEffect(() => store.hold(asker), [asker]);
  const request = useSyncExternalStore(
    store.subscribe,
    () => store.current(asker),
    () => undefined,
  );
  if (!request) return null;
  return <Panel key={request.id} {...props} request={request} lastPress={lastPress} />;
}
