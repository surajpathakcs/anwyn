import { Component, type ReactNode, type RefObject } from "react";

/** How things were just before React changed them. */
export interface Before {
  /** The root's height in pixels. */
  height: number;
  /** A still copy of what was shown, when it's about to be replaced by example content. */
  copy: HTMLElement | null;
  /** What had the focus, if it was inside. */
  focused: HTMLElement | null;
}

function stillCopy(content: HTMLElement): HTMLElement {
  const copy = content.cloneNode(true) as HTMLElement;
  copy.className = "anwyn-skeleton-before";
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  // Twins of these would upset the page's own links, labels and radio groups.
  for (const el of copy.querySelectorAll("[id], [name]")) {
    el.removeAttribute("id");
    el.removeAttribute("name");
  }
  // Animations aren't copied, so parts still arriving are caught as faint as they are.
  if (content.getAnimations({ subtree: true }).length) {
    const now = content.querySelectorAll<HTMLElement>("*");
    copy.querySelectorAll<HTMLElement>("*").forEach((el, i) => {
      el.style.opacity = getComputedStyle(now[i]).opacity;
    });
  }
  Object.assign(copy.style, {
    top: `${content.offsetTop}px`,
    left: `${content.offsetLeft}px`,
    width: `${content.offsetWidth}px`,
  });
  return copy;
}

interface Props {
  loading: boolean;
  content: RefObject<HTMLElement | null>;
  before: RefObject<Before | null>;
  children: ReactNode;
}

/**
 * Remembers the old look each time `loading` turns. A class, because only getSnapshotBeforeUpdate runs while the old
 * content is still in the page.
 */
export class RememberBefore extends Component<Props> {
  override getSnapshotBeforeUpdate(last: Props): Before | null {
    const { loading, content } = this.props;
    const el = content.current;
    if (!el || last.loading === loading) return null;
    const active = document.activeElement;
    return {
      height: el.parentElement?.offsetHeight ?? 0,
      copy: loading ? stillCopy(el) : null,
      focused: active instanceof HTMLElement && el.contains(active) ? active : null,
    };
  }

  override componentDidUpdate(_props: Props, _state: unknown, snapshot: Before | null): void {
    if (snapshot) this.props.before.current = snapshot;
  }

  override render(): ReactNode {
    return this.props.children;
  }
}
