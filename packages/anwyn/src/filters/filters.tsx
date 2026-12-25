import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDayWords } from "../internal/day-context";
import { useMediaQuery } from "../internal/media";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Chip, type Word } from "./chip";
import type { Part } from "./draft";
import { createGlide, type Glide } from "./glide";
import { WORDS } from "./labels";
import { Panel } from "./panel";
import { Search } from "./search";
import { write, type Sentence, type Tongue } from "./sentence";
import { Sign } from "./sign";
import type { Filter, FilterField, FiltersProps } from "./types";
import { useBuilder } from "./use-builder";
import { changes } from "./steps";
import { useFilters } from "./use-filters";
import { useNames } from "./use-options";
import { ENDS, useRow } from "./use-row";
import { SEARCH } from "./verbs";

const NOTHING: readonly Filter[] = [];

/** Filters that read as sentences: "Room is Loft or Garden". Every word opens what can go there. */
export function Filters({
  fields,
  value,
  defaultValue,
  onValueChange,
  search = false,
  locale,
  labels: own,
  theme = "auto",
  className,
  ref,
  ...rest
}: FiltersProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const row = useRef<HTMLDivElement>(null);
  const past = useRef<HTMLSpanElement>(null);
  const isSheet = useMediaQuery("(max-width: 40rem)");
  const labels = { ...WORDS, ...own };
  const days = useDayWords(locale, undefined);
  const { learn, nameOf } = useNames(fields, value ?? defaultValue ?? NOTHING);
  const tongue: Tongue = { labels, locale: days.locale, days: days.words, nameOf };
  const fieldOf = (id: string): FilterField | undefined => fields.find((field) => field.id === id);
  const sentenceOf = (filter: Filter): Sentence => write(filter, fieldOf(filter.field), tongue);

  const store = useFilters({
    value,
    defaultValue,
    onValueChange,
    tell: (before, now) => {
      const isHere = ({ field }: Filter): boolean => field !== SEARCH;
      const { gone, news } = changes(before.filter(isHere), now.filter(isHere));
      if (gone.length > 1) return labels.cleared(gone.length);
      if (gone.length === 1) return labels.removed(sentenceOf(gone[0]).whole);
      return news.map((one) => sentenceOf(one).whole).join(", ");
    },
  });
  const all = store.filters;
  const shown = all.filter(({ field }) => field !== SEARCH);
  const builder = useBuilder({ fields, store, tongue, learn });
  const { draft, mine, soFar, isOpen } = builder;

  const line = useRow({
    row,
    filters: shown,
    onRemove: store.remove,
    onMark: (filter) => store.say(labels.marked(sentenceOf(filter).whole)),
    onUndo: store.undo,
    onType: builder.openNew,
  });

  const glide = useRef<Glide | null>(null);
  useIsoLayoutEffect(() => {
    if (!row.current || !past.current) return;
    const mover = createGlide(row.current, past.current);
    glide.current = mover;
    return () => {
      mover.stop();
      glide.current = null;
    };
  }, []);
  useIsoLayoutEffect(() => glide.current?.settle());

  const wordsOf = (field: FilterField | undefined, sentence: Sentence): Word[] => {
    if (!field) return ["remove"];
    const words: Word[] = fields.length > 1 ? ["field", "verb"] : ["verb"];
    return sentence.value === "" ? [...words, "remove"] : [...words, "value", "remove"];
  };

  const openPart = (filter: Filter): Part | null =>
    isOpen && draft?.origin?.id === filter.id ? draft.origin.part : null;
  const chips = shown.map((filter) => {
    const field = fieldOf(filter.field);
    const isMine = isOpen && soFar !== null && mine?.id === filter.id;
    // Another field or verb is being tried.
    const isTried = isMine && (draft?.field !== filter.field || (draft.is !== null && draft.is !== filter.is));
    const sentence = sentenceOf(filter);
    const words = wordsOf(field, sentence);
    const { stop } = line;
    return {
      at: all.indexOf(filter),
      stop: stop?.id === filter.id ? (words.find((word) => word === stop.part) ?? null) : null,
      node: (stopWord: Word | null) => (
        <Chip
          key={filter.id}
          id={filter.id}
          sentence={isTried ? { ...soFar, whole: sentence.whole } : sentence}
          icon={(isTried ? builder.field : field)?.icon}
          words={words}
          stop={stopWord}
          open={openPart(filter)}
          isDraft={false}
          isMarked={line.marked === filter.id}
          removeLabel={labels.remove(sentence.whole)}
          onOpen={(part) => {
            if (openPart(filter) === part) builder.close();
            else builder.openAt(filter.id, part);
          }}
          onRemove={() => store.remove(filter.id)}
        />
      ),
    };
  });
  const nodes = chips.map(({ at, stop, node }) => ({ at, node: node(stop) }));
  if (isOpen && draft && soFar && !mine) {
    const before = nodes.filter(({ at }) => at < draft.index).length;
    nodes.splice(before, 0, {
      at: draft.index,
      node: (
        <Chip
          key={draft.id}
          id={draft.id}
          sentence={{ ...soFar, whole: "" }}
          icon={builder.field?.icon}
          words={[]}
          stop={null}
          open={null}
          isDraft
          isMarked={false}
          removeLabel=""
          onOpen={() => undefined}
          onRemove={() => undefined}
        />
      ),
    });
  }

  const canClear = shown.length > 1;
  const isAtClear = line.stop?.id === ENDS.clear && (canClear || store.isCleared);
  const isAtChip = chips.some(({ stop }) => stop !== null);
  const isAdding = isOpen && draft?.origin === null;
  const words = all.find(({ field }) => field === SEARCH)?.value;

  return (
    <div {...rest} ref={merged} className={cx("anwyn-filters", className)} data-anwyn-theme={theme}>
      {search ? (
        <Search
          label={labels.search}
          clearLabel={labels.clearSearch}
          value={typeof words === "string" ? words : ""}
          onType={store.search}
        />
      ) : null}
      <div ref={row} role="toolbar" aria-label={labels.row} className="anwyn-filters-row" {...line.handlers}>
        {nodes.map(({ node }) => node)}
        <button
          type="button"
          className="anwyn-filters-add"
          data-anwyn-id={ENDS.add}
          data-anwyn-few={nodes.length > 0 ? "" : undefined}
          tabIndex={isAtChip || isAtClear ? -1 : 0}
          aria-label={labels.add}
          aria-haspopup="dialog"
          aria-expanded={isAdding}
          // Not by disabled, which would drop the focus.
          aria-disabled={fields.length === 0 || undefined}
          onClick={() => {
            if (isAdding) builder.close();
            else builder.openNew();
          }}
        >
          <Sign is="plus" />
          <span>{labels.add}</span>
        </button>
        {canClear || store.isCleared ? (
          <button
            type="button"
            className="anwyn-filters-clear"
            data-anwyn-id={ENDS.clear}
            tabIndex={isAtClear ? 0 : -1}
            onClick={(event) => {
              // The second press of a double one would undo the first.
              if (event.detail > 1) return;
              if (canClear) store.clear();
              else store.undo();
            }}
          >
            {canClear ? labels.clear : labels.undo}
          </button>
        ) : null}
        <span ref={past} className="anwyn-filters-past" aria-hidden="true" inert />
      </div>
      <div aria-live="polite" style={srOnly}>
        <span key={store.said.count}>{store.said.text}</span>
      </div>
      <Panel
        builder={builder}
        labels={labels}
        days={days}
        theme={theme}
        isSheet={isSheet}
        root={root}
        spot={() =>
          (draft?.origin ? line.wordAt(draft.origin) : draft?.id ? line.thing(mine?.id ?? draft.id) : undefined) ??
          line.thing(ENDS.add) ??
          null
        }
        opener={() => (draft?.origin ? line.wordAt(draft.origin) : (line.thing(ENDS.add) ?? null))}
        onBack={() => line.focusOn(draft?.origin ?? null)}
        onSay={store.say}
      />
    </div>
  );
}
