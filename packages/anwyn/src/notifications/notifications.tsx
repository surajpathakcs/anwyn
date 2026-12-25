import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useInView } from "../internal/in-view";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { entries, type Entry } from "./feed";
import { Feed } from "./list";
import { Head } from "./head";
import { Keeper } from "./keeper";
import { Older } from "./older";
import type { NotificationsProps } from "./types";
import { useDealt } from "./use-dealt";
import { useFocus } from "./use-focus";
import { useArrivals, useNews } from "./use-news";
import { useNow } from "./use-now";
import { WORDS } from "./words";

/** A list of what has happened, where new things wait and the row being read stays put. */
export function Notifications({
  items,
  onRead,
  onRemove,
  onMore,
  more = false,
  filter = false,
  empty = "Nothing new.",
  locale = "en-US",
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: NotificationsProps): ReactElement {
  const words = { ...WORDS, ...labels };
  const id = useDomId("anwyn-notifications");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const scroller = useRef<HTMLDivElement>(null);
  const keeper = useRef<Keeper>(null);
  const loose = useRef(false);
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  /** While only the unread are asked for: what was unread then, or has come since. It stays when read. */
  const [only, setOnly] = useState<ReadonlySet<string> | null>(null);
  const [trouble, setTrouble] = useState("");
  const seen = useInView(root);
  const now = useNow(seen);

  const news = useNews(items, pointed || focused || scrolled);
  const said = useArrivals(items, words.fresh);
  const dealt = useDealt(items, { onRead, onRemove }, (what) => setTrouble(words[what]));
  const here = items.filter((notice) => !dealt.isGone(notice));

  const fresh = only ? here.filter((n) => !only.has(n.id) && !dealt.isRead(n) && news.placed.has(n.id)) : [];
  if (only && fresh.length > 0) setOnly(new Set([...only, ...fresh.map((n) => n.id)]));
  const alone = new Set(dealt.pending.keys());
  const folded = new Set([...dealt.pending].flatMap(([key, { ids }]) => ids.filter((one) => one !== key)));
  const list = entries(
    here.filter((n) => !folded.has(n.id) && (!only || only.has(n.id))),
    news.placed,
    open,
    alone,
  );
  // Counted only if letting them in would show them.
  const waiting = here.filter((n) => news.waiting.has(n.id) && (!only || only.has(n.id) || !dealt.isRead(n))).length;
  const unread = here.filter((n) => !dealt.isRead(n));
  const shown = unread.filter((n) => news.placed.has(n.id) && !news.waiting.has(n.id));

  const focus = useFocus(root, scroller, list);
  const latest = useLatest({ list, pointed, focused });

  const idsOf = ({ notice, stack }: Entry): string[] =>
    notice.group !== undefined && open.has(notice.group) ? [notice.id] : [notice.id, ...stack.map((n) => n.id)];
  const readIds = (entry: Entry): string[] => {
    const all = new Set(idsOf(entry));
    return unread.filter((n) => all.has(n.id)).map((n) => n.id);
  };
  const read = (entry: Entry): void => {
    setTrouble("");
    dealt.markRead(readIds(entry));
  };
  const remove = (entry: Entry): void => {
    setTrouble("");
    dealt.remove(entry.notice.id, idsOf(entry));
  };
  const restart = (): void => {
    loose.current = true;
    keeper.current?.settle();
    if (scroller.current) scroller.current.scrollTop = 0;
    setScrolled(false);
  };
  const letIn = (): void => {
    restart();
    news.letIn();
  };
  const choose = (unreadOnly: boolean): void => {
    if (unreadOnly === (only !== null)) return;
    restart();
    news.letIn();
    setOnly(unreadOnly ? new Set(unread.map((n) => n.id)) : null);
  };
  const leave = (still: boolean): void => {
    if (!still) keeper.current?.settle();
  };
  const point = (on: boolean): void => {
    setPointed(on);
    if (!on) focus.over(null); // entering comes after the first `over`
    leave(on || latest.current.focused);
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-notifications", className)}
      data-anwyn-theme={theme}
      onPointerEnter={(event) => {
        rest.onPointerEnter?.(event);
        point(true);
      }}
      onPointerLeave={(event) => {
        rest.onPointerLeave?.(event);
        point(false);
      }}
      onPointerOver={(event) => {
        rest.onPointerOver?.(event);
        focus.over((event.target as Element).closest<HTMLElement>("[data-id]")?.dataset.id ?? null);
      }}
      onPointerCancel={(event) => {
        rest.onPointerCancel?.(event);
        point(false);
      }}
      onFocus={(event) => {
        rest.onFocus?.(event);
        setFocused(true);
        focus.onFocus(event);
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        const { currentTarget, relatedTarget: to, target } = event;
        // Gone nowhere, with the focus where it was: only the window was left.
        if (to ? currentTarget.contains(to) : document.activeElement === target) return;
        setFocused(false);
        focus.onBlur(event);
        leave(latest.current.pointed);
      }}
    >
      <Head
        filter={filter}
        unreadOnly={only !== null}
        unread={shown.length}
        labels={words}
        onChoose={choose}
        onMarkAll={() => {
          setTrouble("");
          dealt.markRead(shown.map((n) => n.id));
        }}
      />
      <div className="anwyn-notifications-window">
        {waiting > 0 ? (
          <button type="button" className="anwyn-notifications-new" onClick={letIn}>
            ↑ {words.fresh(waiting)}
          </button>
        ) : null}
        <Keeper
          ref={keeper}
          scroller={scroller}
          attended={() => latest.current.pointed || latest.current.focused}
          on={focus.reading}
          loose={() => {
            const was = loose.current;
            loose.current = false;
            return was;
          }}
          onScrolled={setScrolled}
        >
          <Feed
            list={list}
            id={id}
            more={more}
            open={open}
            pending={dealt.pending}
            current={focus.current}
            now={now}
            locale={locale}
            labels={words}
            onKeyDown={focus.keys(remove, read)}
            isUnread={(entry) => readIds(entry).length > 0}
            onRead={read}
            onRemove={remove}
            onUndo={dealt.undo}
            onHold={dealt.hold}
            onSpread={(group) => {
              const next = new Set(open);
              if (!next.delete(group)) next.add(group);
              setOpen(next);
            }}
          />
          {list.length === 0 ? <div className="anwyn-notifications-empty">{empty}</div> : null}
          {more && onMore ? <Older onMore={() => (focus.older(), onMore())} labels={words} /> : null}
        </Keeper>
        <div className="anwyn-notifications-trouble" role="alert">
          {trouble}
        </div>
      </div>
      <span role="status" style={srOnly}>
        {said}
      </span>
    </div>
  );
}
