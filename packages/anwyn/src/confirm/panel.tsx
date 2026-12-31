import { useRef, useState, type SyntheticEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { watchPointed } from "../internal/focus-back";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { refuse } from "../internal/refuse";
import { lockScroll } from "../internal/scroll-lock";
import { giveBack, trailOf } from "./give-back";
import { createGrow, type Grow } from "./grow";
import { store, type Request } from "./store";
import type { ConfirmerProps, ConfirmLabels } from "./types";
import { useAnswer } from "./use-answer";

const LABELS: ConfirmLabels = {
  action: "Confirm",
  cancel: "Cancel",
  type: (word) => `Type “${word}” to go on`,
  failed: "That didn't work. Try again.",
  busy: "Working",
  slow: "Still working. Leaving won't stop it.",
  leave: "Leave",
};

/** A question takes no yes until it has been up this long (ms): a second click or a held key isn't an answer. */
const READY = 500;

const plain = (text: string): string => text.normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase();

type PanelProps = ConfirmerProps & { request: Request; lastPress: () => HTMLElement | null };

/** One question, from being asked until it has been answered. */
export function Panel(props: PanelProps): ReactElement {
  const { request, lastPress, labels, theme = "auto", className, ref, onCancel, onClose, ...rest } = props;
  const { options } = request;
  const words = { ...LABELS, ...labels };
  const id = useDomId("anwyn-confirm");
  const dialog = useRef<HTMLDialogElement>(null);
  const merged = useMergedRefs(dialog, ref);
  const field = useRef<HTMLInputElement>(null);
  const safe = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const from = useRef<{ trail: HTMLElement[]; pointed: () => boolean } | null>(null);
  const motion = useRef<Grow | null>(null);
  const shownAt = useRef(0);
  const [typed, setTyped] = useState("");
  const matches = options.type === undefined || plain(typed) === plain(options.type);

  const shut = (): void => {
    const el = dialog.current;
    if (!el?.open) return;
    el.close();
    if (from.current) giveBack(from.current.trail, from.current.pointed());
  };
  const answer = useAnswer(request.id, options, words.failed, (yes) => {
    void (motion.current?.play("out") ?? Promise.resolve()).then(() => {
      // Closed first, so the focus is home before the app hears, and whatever it does next starts from there.
      shut();
      store.answer(request.id, yes);
    });
  });
  const working = answer.state !== "asking";

  const latest = useRef(shut);
  useIsoLayoutEffect(() => {
    latest.current = shut;
  });
  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    // A press in the question before this one isn't what asked.
    const pressed = lastPress();
    const holding = document.activeElement === document.body ? null : document.activeElement;
    const asked = pressed?.isConnected && !pressed.closest(".anwyn-confirm") ? pressed : holding;
    const watch = watchPointed(el);
    from.current = { trail: trailOf(asked), pointed: watch.pointed };
    const unlock = lockScroll();
    el.showModal();
    shownAt.current = performance.now();
    (field.current ?? (options.danger ? safe : action).current)?.focus({ preventScroll: true });
    const moves = createGrow(el, asked);
    motion.current = moves;
    void moves.play("in");
    return () => {
      latest.current();
      moves.dispose();
      watch.stop();
      unlock();
    };
  }, [lastPress, options]);

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    event.stopPropagation(); // a form around the Confirmer isn't being sent
    if (performance.now() - shownAt.current < READY) return;
    if (matches) void answer.yes();
    else refuse(field.current);
  };

  return (
    <dialog
      {...rest}
      ref={merged}
      className={cx("anwyn-confirm", className)}
      data-anwyn-theme={theme}
      data-danger={options.danger ? "" : undefined}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={options.text ? `${id}-text` : undefined}
      onCancel={(event) => {
        onCancel?.(event);
        event.preventDefault();
        answer.no();
      }}
      onClose={(event) => {
        onClose?.(event);
        const el = event.currentTarget;
        // Told late: if it's open again, as when React mounts twice, or if we closed it, it's old news.
        if (el.open || answer.done.current) return;
        // The browser closes on a second Escape whatever we say. A yes under way still has to be seen.
        if (answer.busy.current) el.showModal();
        else answer.no();
      }}
    >
      <form
        noValidate
        onSubmit={submit}
        onKeyDown={(event) => {
          // A key still down from before presses nothing here. Typing a run of spaces is left alone.
          const presses = event.key === "Enter" || (event.key === " " && event.target instanceof HTMLButtonElement);
          if (event.repeat && presses) event.preventDefault();
        }}
      >
        <h2 id={`${id}-title`}>{options.title}</h2>
        {options.text ? <p id={`${id}-text`}>{options.text}</p> : null}
        {options.type === undefined ? null : (
          <label className="anwyn-confirm-type">
            <span>{words.type(options.type)}</span>
            <input
              ref={field}
              value={typed}
              readOnly={working}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(event) => setTyped(event.currentTarget.value)}
            />
          </label>
        )}
        <div role="alert" className="anwyn-confirm-error">
          {answer.error}
        </div>
        <div role="status" className="anwyn-confirm-slow">
          {answer.state === "slow" ? words.slow : working ? <span>{words.busy}</span> : null}
        </div>
        {/* Never disabled outright: that would drop the focus on the floor. */}
        <div className="anwyn-confirm-actions">
          <button
            ref={safe}
            type="button"
            className="anwyn-confirm-cancel"
            aria-disabled={answer.state === "busy" || undefined}
            onClick={answer.no}
          >
            {answer.state === "slow" ? words.leave : (options.cancel ?? words.cancel)}
          </button>
          <button
            ref={action}
            type="submit"
            className="anwyn-confirm-action"
            aria-disabled={working || !matches || undefined}
            aria-busy={working || undefined}
          >
            <span>{options.action ?? words.action}</span>
            {working ? <i aria-hidden="true" /> : null}
          </button>
        </div>
      </form>
    </dialog>
  );
}
