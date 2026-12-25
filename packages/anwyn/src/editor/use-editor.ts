// Ties the editor to React: what the app holds, what the form knows, and what's going on around the text.
import { useEffect, useMemo, useState, useSyncExternalStore, type RefObject } from "react";
import { useFormValue, type Held } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { EVERYTHING, allowing } from "./allow";
import { listenClip } from "./clip";
import { coreOf, type Core } from "./core";
import type { Look } from "./look";
import { listen } from "./input";
import { htmlOf, treeOf } from "./tree";
import type { EditorProps } from "./types";

interface Options extends Pick<EditorProps, "value" | "defaultValue" | "onValueChange" | "allow" | "maxLength"> {
  text: RefObject<HTMLDivElement | null>;
  bar: RefObject<HTMLDivElement | null>;
  isLocked: boolean;
  onLink: () => void;
}

interface Editing {
  core: Core;
  look: Look;
  held: Held;
  /** A form was to be sent, and it's required and empty. */
  isMissing: boolean;
  setMissing: (isMissing: boolean) => void;
  /** What the server draws. It's never changed: React would write it over the text. */
  first: { __html: string };
}

export function useEditor({
  text,
  bar,
  value,
  defaultValue = "",
  onValueChange,
  allow,
  maxLength,
  isLocked,
  onLink,
}: Options): Editing {
  const names = (allow ?? EVERYTHING).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a list written in place is a new one each time
  const allowed = useMemo(() => allowing(allow), [names]);
  const most = maxLength ?? Infinity;
  const [core] = useState(() => coreOf(value ?? defaultValue, { allow: allowed, most, isLocked }));
  const [first] = useState(() => ({ __html: htmlOf(treeOf(core.look().doc, true)) }));
  const look = useSyncExternalStore(core.subscribe, core.look, core.look);
  const [isMissing, setMissing] = useState(false);
  if (isMissing && look.html !== "") setMissing(false);
  const { ask, held } = useFormValue([look.html], ([html]) => core.start(html));

  const now = useLatest({ defaultValue, onLink });
  const change = useLatest((html: string) => {
    ask([html]);
    onValueChange?.(html);
  });
  useIsoLayoutEffect(() => {
    core.rule({ allow: allowed, most, isLocked, onValueChange: (html) => change.current(html) });
    if (value !== undefined) core.give(value);
  });

  useIsoLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    core.attach(el, () => {
      const [tools, stand] = [bar.current, bar.current?.dataset.anwynStand];
      return {
        over: stand === "row" ? (tools?.offsetHeight ?? 0) : 0,
        under: stand === "dock" ? (tools?.offsetHeight ?? 0) : 0,
      };
    });
    const stops = [
      listen(el, core, {
        onLink: () => now.current.onLink(),
        onTools: () => bar.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus(),
      }),
      listenClip(el, core),
    ];
    return () => {
      for (const stop of stops) stop();
      core.attach(null);
    };
  }, [core, text, bar, now]);

  useEffect(() => {
    const onReset = (event: Event): void => {
      const form = held.ref.current ? held.ref.current.form : text.current?.closest("form");
      if (!form || event.target !== form || event.defaultPrevented) return;
      core.start(now.current.defaultValue);
      setMissing(false);
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, [core, held.ref, text, now]);

  return { core, look, held, isMissing, setMissing, first };
}

/** Whether a <fieldset> around it is disabled. The browser only tells its own fields of that. */
export function useFieldset(root: RefObject<HTMLElement | null>): boolean {
  const [isOff, setOff] = useState(false);
  useIsoLayoutEffect(() => {
    const sets: Element[] = [];
    for (let el = root.current?.closest("fieldset"); el; el = el.parentElement?.closest("fieldset")) sets.push(el);
    if (sets.length === 0) return;
    const look = (): void => setOff(sets.some((el) => el.matches(":disabled")));
    look();
    const watch = new MutationObserver(look);
    for (const el of sets) watch.observe(el, { attributeFilter: ["disabled"] });
    return () => watch.disconnect();
  }, [root]);
  return isOff;
}
