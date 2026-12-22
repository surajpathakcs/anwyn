import { useSyncExternalStore } from "react";

const never = (): (() => void) => () => undefined;

/** False on the server and for the first render over its markup, true from then on. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
