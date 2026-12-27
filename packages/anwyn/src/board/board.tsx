import { useRef, type ReactElement } from "react";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { Card } from "./card";
import { Column } from "./column";
import { WORDS } from "./labels";
import type { BoardProps, BoardLabels } from "./types";
import { useBoard } from "./use-board";
import { useWrite } from "./use-write";
import { Writer } from "./writer";

/** Cards in columns. You carry a card, by mouse, finger or keys, and the board makes room. */
export function Board<T>({
  columns,
  onColumnsChange,
  keyOf: given,
  nameOf,
  children,
  label,
  onAdd,
  onWrite,
  onOpen,
  empty,
  labels,
  theme = "auto",
  className,
  ...rest
}: BoardProps<T>): ReactElement {
  const say: Required<BoardLabels> = { ...WORDS, ...labels };
  const keyOf = asText(given);
  const id = useDomId("anwyn-board");
  const track = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const { heard, announce, lifted, handlers } = useBoard(
    { columns, onColumnsChange, onOpen, keyOf, nameOf },
    say,
    track,
    layer,
  );
  const writing = useWrite({ columns, onWrite }, say, announce);

  return (
    <div role="group" aria-label={label} {...rest} className={cx("anwyn-board", className)} data-anwyn-theme={theme}>
      <div ref={track} className="anwyn-board-track">
        {columns.map((column, c) => (
          <Column
            key={column.id}
            column={column}
            titleId={`${id}-${c}`}
            labels={say}
            empty={empty ?? say.empty}
            onAdd={onWrite ? writing.open : onAdd}
            writer={
              onWrite && writing.column === column.id ? (
                <Writer
                  label={say.write}
                  count={column.cards.length}
                  onKeep={(lines) => writing.keep(column.id, lines)}
                  onClose={() => writing.close(column.id)}
                />
              ) : null
            }
          >
            {column.cards.map((card) => (
              <Card
                key={keyOf(card)}
                id={keyOf(card)}
                name={nameOf(card)}
                roleDescription={say.card}
                helpId={`${id}-help`}
                lifted={lifted === keyOf(card)}
                opens={onOpen !== undefined}
                handlers={handlers}
              >
                {children(card)}
              </Card>
            ))}
          </Column>
        ))}
      </div>
      {/* Filled by hand with the cards in the air. */}
      <div ref={layer} className="anwyn-board-layer" popover="manual" aria-hidden="true" />
      <span id={`${id}-help`} hidden>
        {onOpen ? `${say.help} ${say.openHelp}` : say.help}
      </span>
      <span role="status" style={srOnly}>
        {heard}
      </span>
    </div>
  );
}
