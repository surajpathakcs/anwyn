// What an Alert and a Banner share: the icon, the words, the action and the close button.
import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useHydrated } from "../internal/hydrated";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Icon } from "./icon";
import { LABELS } from "./labels";
import { earlyScript, keepClosed, useClosedBefore } from "./remember";
import type { BannerProps } from "./types";
import { useOpen } from "./use-open";

const ROLES = { off: undefined, polite: "status", assertive: "alert" } as const;

export function Message({
  kind,
  tone = "info",
  title,
  children,
  action,
  icon,
  open,
  defaultOpen = true,
  onOpenChange,
  live,
  sticky = false,
  remember,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: BannerProps & { kind: "card" | "banner" }): ReactElement {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const hydrated = useHydrated();
  const { gone, appeared, close } = useOpen(root, {
    open,
    defaultOpen,
    before: useClosedBefore(remember),
    onClosed: () => {
      if (remember !== undefined) keepClosed(remember);
      onOpenChange?.(false);
    },
  });
  const said = live ?? (appeared ? (tone === "bad" ? "assertive" : "polite") : "off");

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-alert", className)}
      hidden={gone}
      data-anwyn-theme={theme}
      data-anwyn-tone={tone}
      data-anwyn-kind={kind}
      data-anwyn-sticky={sticky ? "" : undefined}
      // The early script may have hidden it already.
      suppressHydrationWarning={remember !== undefined}
    >
      {remember !== undefined && !hydrated ? (
        <script dangerouslySetInnerHTML={{ __html: earlyScript(remember) }} />
      ) : null}
      {icon === null ? null : (
        <span className="anwyn-alert-icon" aria-hidden="true">
          {icon ?? <Icon tone={tone} />}
        </span>
      )}
      <div className="anwyn-alert-main">
        <div className="anwyn-alert-words" role={ROLES[said]}>
          <span style={srOnly}>{words[tone]}: </span>
          {title === undefined || title === null ? null : <div className="anwyn-alert-title">{title}</div>}
          {children === undefined || children === null ? null : <div className="anwyn-alert-text">{children}</div>}
        </div>
        {action === undefined || action === null ? null : <div className="anwyn-alert-action">{action}</div>}
      </div>
      {onOpenChange || remember !== undefined ? (
        // A press by key counts no clicks.
        <button
          type="button"
          className="anwyn-alert-close"
          aria-label={words.close}
          onClick={(event) => close(event.detail > 0)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
