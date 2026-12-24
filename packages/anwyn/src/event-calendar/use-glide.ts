import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Carry } from "./carry";
import { createGlide, type Glide } from "./glide";
import type { Item } from "./items";

/** Whatever changed place glides there, unless the page turned. */
export function useGlide(
  body: RefObject<HTMLDivElement | null>,
  items: readonly Item[],
  page: string,
  carry: RefObject<Carry | null>,
  flying: RefObject<string | null>,
): void {
  const glide = useRef<{ of: HTMLElement; run: Glide } | null>(null);
  useIsoLayoutEffect(() => {
    if (!body.current) return;
    if (glide.current?.of !== body.current) glide.current = { of: body.current, run: createGlide(body.current) };
    glide.current.run.update(page, flying.current);
    // Changed by the app while something is in hand: it stays there, over the new page.
    carry.current?.refresh();
  }, [body, items, page, carry, flying]);
}
