import { useEffect, useState, type RefObject } from "react";

export interface InViewOptions {
  /** As IntersectionObserver's rootMargin. Default "0px". */
  rootMargin?: string;
  /** 0 to 1: how much must be visible. Default 0. */
  threshold?: number;
}

/** Calls `onChange` whenever `el` enters or leaves the viewport. Returns a function that stops watching. */
export function observeInView(
  el: Element,
  onChange: (inView: boolean) => void,
  options: InViewOptions = {},
): () => void {
  if (typeof IntersectionObserver === "undefined") {
    onChange(true);
    return () => {};
  }
  const threshold = options.threshold ?? 0;
  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (entry) onChange(entry.isIntersecting && entry.intersectionRatio >= threshold);
    },
    { rootMargin: options.rootMargin ?? "0px", threshold },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** Whether the element is in view. With `once`, stays true after the first time. False on the server. */
export function useInView(ref: RefObject<Element | null>, options: InViewOptions & { once?: boolean } = {}): boolean {
  const [inView, setInView] = useState(false);
  const { rootMargin, threshold, once } = options;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let stop = (): void => {};
    stop = observeInView(
      el,
      (v) => {
        setInView(v);
        if (v && once) stop();
      },
      { rootMargin, threshold },
    );
    return () => stop();
  }, [ref, rootMargin, threshold, once]);
  return inView;
}
