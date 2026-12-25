import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { Mark } from "./mark";
import type { LoaderProps } from "./types";
import { useWait } from "./use-wait";

/** A sign of waiting that holds back for quick work, and says more the longer it lasts. */
export function Loader({
  kind = "ring",
  size,
  label = "Loading",
  after = 300,
  late = [],
  theme = "auto",
  className,
  style,
  ...rest
}: LoaderProps): ReactElement {
  const first = Math.max(0, after);
  const passed = useWait([first, ...late.map((step) => step.after)]);
  // The last of those whose time has come, however they're listed.
  const now = late
    .filter((step) => step.after <= passed)
    .sort((a, b) => a.after - b.after)
    .at(-1);

  const chosen: Record<string, string> = { "--anwyn-loader-after": `${first}ms` };
  if (size !== undefined) chosen["--anwyn-loader-size"] = `${size}px`;

  return (
    <span
      {...rest}
      className={cx("anwyn-loader", className)}
      style={{ ...chosen, ...style }}
      data-anwyn-theme={theme}
      data-anwyn-kind={kind}
      data-anwyn-late={late.length ? "" : undefined}
    >
      <Mark kind={kind} />
      {/* There from the start and empty, so that what arrives in it is read out. */}
      <span role="status" className="anwyn-loader-says">
        {now ? (
          <span key={now.after} className="anwyn-loader-words">
            {now.text}
          </span>
        ) : passed >= first ? (
          <span style={srOnly}>{label}</span>
        ) : null}
      </span>
    </span>
  );
}
