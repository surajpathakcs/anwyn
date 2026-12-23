import { useCallback, useRef, useState, useSyncExternalStore, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { arrange } from "./arrange";
import { Card } from "./card";
import type { Message } from "./store";
import { store } from "./toast";
import type { ToasterProps } from "./types";
import { useSpread } from "./use-spread";

const NONE: readonly Message[] = [];

/** Shows what `toast` says. Put one in the page, near the root. */
export function Toaster({
  place = "bottom-right",
  label = "Messages",
  closeLabel = "Close",
  theme = "auto",
  className,
  ref,
  ...rest
}: ToasterProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const messages = useSyncExternalStore(store.subscribe, store.get, () => NONE);
  const [heights, setHeights] = useState<Readonly<Record<string, number>>>({});
  const measured = useCallback(
    (id: string, height: number) => setHeights((now) => (now[id] === height ? now : { ...now, [id]: height })),
    [],
  );
  const staying = messages.filter(({ leaving }) => !leaving);
  const spread = useSpread(root, staying.length > 0);
  const lies = arrange(
    staying.map(({ id }) => heights[id] ?? 0),
    spread,
  );
  // One on its way out leaves from the place that the next one takes.
  const lieOf = (message: Message) => {
    const ahead = messages.slice(0, messages.indexOf(message)).filter(({ leaving }) => !leaving).length;
    return lies[ahead] ?? { away: 0, scale: 1, height: heights[message.id] ?? 0, seen: true };
  };
  const last = lies.at(-1);

  // The top layer, so messages show over an open dialog too. Entered afresh by the first message.
  const any = messages.length > 0;
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!any || !el || !("showPopover" in el)) return;
    el.showPopover();
    return () => el.hidePopover();
  }, [any]);

  const newest = staying.at(0);
  return (
    <>
      {/* Apart from the messages, since it has to be in the page before there's something to say. */}
      <div role="status" style={srOnly}>
        {newest ? (
          <>
            {newest.title} {newest.text}
          </>
        ) : null}
      </div>
      <section
        {...rest}
        ref={merged}
        popover="manual"
        aria-label={label}
        className={cx("anwyn-toaster", className)}
        data-anwyn-theme={theme}
        data-place={place}
        data-spread={spread || undefined}
        hidden={!any}
      >
        <ol style={{ height: last ? last.away + last.height : 0 }}>
          {messages.map((message, i) => (
            <Card
              key={message.id}
              message={message}
              lie={lieOf(message)}
              order={messages.length - i}
              waiting={!spread}
              closeLabel={closeLabel}
              onHeight={measured}
            />
          ))}
        </ol>
      </section>
    </>
  );
}
