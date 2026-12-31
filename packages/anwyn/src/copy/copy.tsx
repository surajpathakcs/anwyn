import { useEffect, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { cut } from "./cut";
import { Selected } from "./selected";
import type { CopyLabels, CopyProps } from "./types";
import { write, type Outcome } from "./write";

const LABELS: CopyLabels = {
  copy: "Copy",
  copied: "Copied",
  failed: "Couldn't copy. It's selected, to copy by hand.",
  missing: "Couldn't get it. Try again.",
};

/** How long the tick stays (ms). */
const SEEN = 2000;

type State = { is: "idle" | "busy" } | { is: "done" | "failed"; text: string | null; of: CopyProps["value"] };

/** A button that copies, and shows that it has. */
export function Copy({
  value,
  children,
  showValue = false,
  labels,
  theme = "auto",
  className,
  ...rest
}: CopyProps): ReactElement {
  const words = { ...LABELS, ...labels };
  const id = useDomId("anwyn-copy");
  const button = useRef<HTMLButtonElement>(null);
  const [held, setState] = useState<State>({ is: "idle" });
  // A different value hasn't been copied.
  const state: State = "of" in held && typeof value === "string" && held.of !== value ? { is: "idle" } : held;
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (state.is !== "done") return;
    const timer = setTimeout(() => setState({ is: "idle" }), SEEN);
    return () => clearTimeout(timer);
  }, [state.is, held]);

  const press = (): void => {
    const el = button.current;
    if (busy.current || !el) return;
    busy.current = true;
    const answer = write(value, el.parentElement ?? document.body);
    setState({ is: "busy" });
    void answer.then((outcome: Outcome) => {
      busy.current = false;
      if (alive.current) setState({ is: outcome.copied ? "done" : "failed", text: outcome.text, of: value });
    });
  };

  const shown = showValue && typeof value === "string" ? cut(value) : null;
  const failed = state.is === "failed" ? state : null;
  /** What is laid out to be copied by hand. */
  const byHand = failed?.text ?? null;
  const said = state.is === "done" ? words.copied : failed ? (failed.text === null ? words.missing : words.failed) : "";

  return (
    <span
      {...rest}
      className={cx("anwyn-copy", className)}
      data-anwyn-theme={theme}
      data-anwyn-shows={shown ? "" : undefined}
    >
      {shown ? (
        <span
          className="anwyn-copy-value"
          dir="ltr"
          title={value as string}
          onCopy={(event) => {
            // The two halves are one line.
            const picked = String(window.getSelection());
            if ((value as string).includes("\n") || !picked.includes("\n")) return;
            event.preventDefault();
            event.clipboardData.setData("text/plain", picked.replaceAll("\n", ""));
          }}
        >
          <span>{shown[0]}</span>
          {shown[1] ? <span>{shown[1]}</span> : null}
        </span>
      ) : null}
      <button
        ref={button}
        type="button"
        className="anwyn-copy-button"
        aria-label={children ? undefined : words.copy}
        aria-busy={state.is === "busy" || undefined}
        data-anwyn-state={state.is}
        onClick={press}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect className="anwyn-copy-back" x="7" y="3" width="10" height="10" rx="2.5" />
          <rect className="anwyn-copy-front" x="3" y="7" width="10" height="10" rx="2.5" />
          <path className="anwyn-copy-tick" d="M4.5 10.5 8.400 14.400 15.500 6.500" pathLength={1} />
        </svg>
        {children ? (
          // Both are always there, one over the other, so the width is that of the longer.
          <span className="anwyn-copy-words">
            <span aria-hidden={state.is === "done" || undefined}>{children}</span>
            <span aria-hidden={state.is !== "done" || undefined}>{words.copied}</span>
          </span>
        ) : null}
      </button>
      <span role="status" style={srOnly}>
        {byHand === null ? said : ""}
      </span>
      {failed?.text === null ? (
        <span className="anwyn-copy-missing" aria-hidden="true">
          {words.missing}
        </span>
      ) : null}
      {byHand === null ? null : (
        <Selected id={id} text={byHand} words={words.failed} button={button} onClose={() => setState({ is: "idle" })} />
      )}
    </span>
  );
}
