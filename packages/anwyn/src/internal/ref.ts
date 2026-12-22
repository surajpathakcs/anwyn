import { useCallback, useEffect, useLayoutEffect, useRef, type Ref, type RefCallback, type RefObject } from "react";

/** useLayoutEffect in the browser, useEffect on the server (no warning). */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const noop = (): void => {};

function assign<T>(ref: Ref<T> | undefined, node: T | null): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(node);
    return typeof cleanup === "function" ? cleanup : () => void ref(null);
  }
  if (ref) {
    ref.current = node;
    return () => {
      ref.current = null;
    };
  }
  return noop;
}

/** One callback ref that sets both refs. Uses React 19's ref cleanup. */
export function useMergedRefs<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      const undoA = assign(a, node);
      const undoB = assign(b, node);
      return () => {
        undoA();
        undoB();
      };
    },
    [a, b],
  );
}

/** A ref that always holds the latest value, for reading props inside long-lived effects. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
