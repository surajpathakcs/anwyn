// Takes note of where things are before a change, and moves them once it's drawn.
import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { arrive, fly, glide, grow, spotOf, still, vanish, type Spot } from "./travel";

type El = RefObject<HTMLElement | null>;

interface Note {
  values: string;
  height: number;
  tags: Map<string, DOMRect>;
  pick: { value: string; label: string; from: Spot } | null;
}

export interface Travel {
  /** Call before the chosen values change. `pick` is what's on its way, and the element its words leave. */
  note: (pick?: { value: string; label: string; row: Element }) => void;
  /** Call before this tag is taken out. */
  drop: (value: string) => void;
}

const tagsIn = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>("[data-anwyn-tag]")];

/** `box` is the field; `values` says what's chosen. */
export function useTravel(root: El, box: El, values: string): Travel {
  const noted = useRef<Note | null>(null);

  useIsoLayoutEffect(() => {
    const was = noted.current;
    const host = root.current;
    const field = box.current;
    if (!was || !host || !field || was.values === values) return;
    noted.current = null;
    const tags = tagsIn(field);
    for (const el of [field, ...tags]) still(el);
    grow(field, was.height);
    for (const tag of tags) {
      const before = was.tags.get(tag.dataset.anwynTag ?? "");
      if (before) glide(tag, before);
    }
    const { pick } = was;
    if (!pick) return;
    const tag = tags.find((one) => one.dataset.anwynTag === pick.value);
    const to = tag ? tag.firstElementChild : field.querySelector("input[role=combobox]");
    if (!(to instanceof HTMLElement)) return;
    still(to);
    fly(host, pick.label, pick.from, to);
    if (tag) arrive(tag);
  }, [root, box, values]);

  useEffect(() => {
    const host = root.current;
    return () => host?.querySelectorAll(".anwyn-combobox-flight").forEach((el) => el.remove());
  }, [root]);

  return {
    note: (pick) => {
      const field = box.current;
      if (!field || prefersReducedMotion()) return;
      noted.current = {
        values,
        height: field.getBoundingClientRect().height,
        tags: new Map(tagsIn(field).map((tag) => [tag.dataset.anwynTag ?? "", tag.getBoundingClientRect()])),
        pick: pick ? { value: pick.value, label: pick.label, from: spotOf(pick.row) } : null,
      };
    },
    drop: (value) => {
      const host = root.current;
      const field = box.current;
      if (!host || !field || prefersReducedMotion()) return;
      const tag = tagsIn(field).find((one) => one.dataset.anwynTag === value);
      if (tag) vanish(host, tag);
    },
  };
}
