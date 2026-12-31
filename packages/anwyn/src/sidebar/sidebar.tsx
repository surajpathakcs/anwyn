import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useHydrated } from "../internal/hydrated";
import { useMergedRefs } from "../internal/ref";
import { useLastPress } from "../internal/use-last-press";
import { Column, type ColumnProps } from "./column";
import { Drawer } from "./drawer";
import { LABELS } from "./labels";
import { earlyScript } from "./remember";
import type { SidebarProps } from "./types";
import { useDrawer } from "./use-drawer";
import { useFolded } from "./use-folded";
import { useFolders } from "./use-folders";
import { useNarrow } from "./use-narrow";
import { useReady } from "./use-ready";

/**
 * The menu at the side of an app. It folds to its icons without the icons moving, and in a small window it's a
 * drawer behind a button.
 */
export function Sidebar({
  groups,
  label = "Main",
  brand,
  brandSmall,
  end,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  remember,
  open,
  onOpenChange,
  as = "a",
  render,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: SidebarProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const hydrated = useHydrated();
  const contained = (rest as Record<string, unknown>)["data-anwyn-contained"] !== undefined;
  const narrow = useNarrow(root, contained);
  const isFolded = useFolded({ collapsed, defaultCollapsed, onCollapsedChange, remember, keys: !narrow });
  const folders = useFolders(groups);
  const drawer = useDrawer(narrow, open, onOpenChange);
  const lastPress = useLastPress();
  useReady(root);
  const words = { ...LABELS, ...labels };
  const column: Omit<ColumnProps, "collapsed"> = {
    groups,
    label,
    brand,
    brandSmall,
    end,
    link: render ?? as,
    holds: words.holds,
    folders,
  };
  // Only in the server's HTML and while it's being taken over, and not where the prop decides.
  const early = !hydrated && remember !== undefined && collapsed === undefined ? earlyScript(remember) : undefined;

  return (
    <div {...rest} ref={merged} className={cx("anwyn-sidebar", className)} data-anwyn-theme={theme}>
      <button
        type="button"
        className="anwyn-sidebar-toggle"
        aria-label={words.open}
        aria-haspopup="dialog"
        aria-expanded={drawer.open}
        onClick={() => drawer.set(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 8h16M4 16h16" />
        </svg>
      </button>
      <Column {...column} collapsed={isFolded} early={early} />
      {drawer.here ? (
        <Drawer
          open={drawer.open}
          contained={contained}
          label={label}
          closeLabel={words.close}
          onClose={() => drawer.set(false)}
          lastPress={lastPress}
          onGone={drawer.gone}
        >
          <Column {...column} collapsed={false} onPick={() => drawer.set(false)} />
        </Drawer>
      ) : null}
    </div>
  );
}
