import { useEffect, useRef, type CSSProperties, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { whenStill } from "../internal/still";
import type { Lie } from "./arrange";
import { Mark } from "./mark";
import type { Message } from "./store";
import { store } from "./toast";
import { useCountdown } from "./use-countdown";
import { useSwipe } from "./use-swipe";

interface CardProps {
  message: Message;
  lie: Lie;
  /** Its place from the back. */
  order: number;
  /** Whether its time runs. */
  waiting: boolean;
  closeLabel: string;
  onHeight: (id: string, height: number) => void;
  /** Told as it leaves, before anything in it is out of reach. */
  onLeave: (message: HTMLElement) => void;
}

/** One message. */
export function Card({ message, lie, order, waiting, closeLabel, onHeight, onLeave }: CardProps): ReactElement {
  const { id, title, text, action, status, time, version, leaving } = message;
  const item = useRef<HTMLLIElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const close = (): void => store.close(id);

  useCountdown({ time, version, running: waiting && !leaving && status !== "busy" }, close);
  const swipe = useSwipe(face, close);

  // Before the browser takes the focus out of what can no longer be pressed.
  useIsoLayoutEffect(() => {
    if (leaving && item.current) onLeave(item.current);
  }, [leaving, onLeave]);

  useIsoLayoutEffect(() => {
    const el = words.current;
    if (!el) return;
    const measure = (): void => onHeight(id, el.offsetHeight);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [id, onHeight]);

  // It's forgotten once every movement in it is over, or at once if there are none.
  useEffect(() => {
    if (!leaving || !item.current) return;
    let current = true;
    void whenStill(item.current).then(() => {
      if (current) store.drop(id);
    });
    return () => {
      current = false;
    };
  }, [leaving, id]);

  return (
    <li
      ref={item}
      className="anwyn-toast"
      data-status={status}
      data-leaving={leaving || undefined}
      data-seen={lie.seen || undefined}
      inert={leaving || !lie.seen}
      style={
        {
          "--anwyn-toast-away": `${lie.away}px`,
          "--anwyn-toast-scale": lie.scale,
          "--anwyn-toast-height": `${lie.height}px`,
          zIndex: order,
        } as CSSProperties
      }
    >
      <div ref={face} className="anwyn-toast-face" onPointerDown={swipe}>
        <div ref={words} className="anwyn-toast-words">
          {status === "plain" ? null : <Mark />}
          {/* New words come in afresh. */}
          <div key={version} className="anwyn-toast-text">
            <p>{title}</p>
            {text !== undefined ? <p>{text}</p> : null}
          </div>
          {action ? (
            <button
              type="button"
              className="anwyn-toast-action"
              onClick={() => {
                action.onPress();
                close();
              }}
            >
              {action.label}
            </button>
          ) : null}
          <button type="button" className="anwyn-toast-close" aria-label={closeLabel} onClick={close}>
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M7 7 17 17M17 7 7 17" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}
