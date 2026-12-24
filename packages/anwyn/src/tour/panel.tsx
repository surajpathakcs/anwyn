// The dialog, from the moment the tour opens until the light has gone.
import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Card } from "./card";
import { LABELS } from "./labels";
import type { TourProps } from "./types";
import { useStage } from "./use-stage";
import { useWalk } from "./use-walk";

export function Panel({
  steps,
  open,
  onOpenChange,
  step,
  defaultStep,
  onStepChange,
  labels,
  theme = "auto",
  className,
  ref,
  onCancel,
  onClose,
  lastPress,
  onGone,
  ...rest
}: TourProps & { lastPress: () => HTMLElement | null; onGone: () => void }): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const merged = useMergedRefs(dialog, ref);
  const id = useDomId("anwyn-tour");

  const walk = useWalk({ steps, open, step, defaultStep, onStepChange, onOpenChange }, card, body);
  const at = walk.shown?.at ?? walk.index;
  const current = steps.at(at);
  const leave = (): void => onOpenChange(false, "left");
  const closed = useStage(
    { dialog, light, card, body, title },
    { open, shown: walk.shown, step: current, cross: walk.cross, move: walk.move, leave, lastPress, onGone },
  );
  const press = walk.shown !== null && current?.press === true && walk.shown.target !== null;

  return (
    <dialog
      {...rest}
      ref={merged}
      className={cx("anwyn-tour", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={!open ? "leaving" : walk.shown ? "ready" : "waiting"}
      data-press={press || undefined}
      aria-modal={!press}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-count ${id}-text`}
      onCancel={(event) => {
        onCancel?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        event.preventDefault(); // so it leaves, instead of vanishing
        leave();
      }}
      onClose={(event) => {
        onClose?.(event);
        if (event.target === event.currentTarget) closed();
      }}
    >
      <div ref={light} className="anwyn-tour-light" aria-hidden="true" />
      <div ref={card} className="anwyn-tour-card">
        {current ? (
          <Card
            id={id}
            step={current}
            at={at}
            of={steps.length}
            labels={{ ...LABELS, ...labels }}
            body={body}
            title={title}
            move={walk.move}
            leave={leave}
          />
        ) : (
          <div ref={body} />
        )}
      </div>
    </dialog>
  );
}
