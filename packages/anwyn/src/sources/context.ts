import { createContext, useContext, useSyncExternalStore } from "react";
import type { Store, Where } from "./store";
import type { Source, SourceLabels } from "./types";

export interface Around {
  store: Store;
  byId: ReadonlyMap<string, Source>;
  labels: Required<SourceLabels>;
}

export const AroundContext = createContext<Around | null>(null);
/** Null outside Sources. */
export const useAround = (): Around | null => useContext(AroundContext);

const nothing: readonly string[] = [];
const none = (): readonly string[] => nothing;
const deaf = (): (() => void) => () => undefined;

/** Draws again as the order changes. */
export const useOrder = (store: Store | undefined): readonly string[] =>
  useSyncExternalStore(store?.subscribe ?? deaf, store?.order ?? none, none);

/** Whether any of these is pointed at over there. */
export const useLit = (store: Store | undefined, where: Where, ids: readonly string[]): boolean =>
  useSyncExternalStore(
    store?.subscribe ?? deaf,
    () => store?.lit(where).some((id) => ids.includes(id)) ?? false,
    () => false,
  );
