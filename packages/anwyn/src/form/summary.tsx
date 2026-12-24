import type { ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import type { FormShared } from "./context";

/** The line above the button: how many things are wrong, each a way to it, or why it didn't send. */
export function Summary({ status, labels, items, go }: Omit<FormShared, "back" | "register">): ReactElement {
  return (
    <div className="anwyn-form-summary" aria-live="polite">
      {status === "failed" ? <p>{labels.failed}</p> : null}
      {status !== "failed" && items.length ? (
        <>
          <p>{labels.look(items.length)}</p>
          <ul>
            {items.map(({ name, label, message }) => (
              <li key={name}>
                {label ? (
                  <button type="button" onClick={() => go(name)}>
                    {label}
                    <span style={srOnly}>: {message}</span>
                  </button>
                ) : (
                  message
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
