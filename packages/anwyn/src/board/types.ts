import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

/** One column and what's in it. */
export interface BoardColumn<T> {
  /** A stable, unique id. */
  id: string;
  /** Shown above the cards, and said as they move. */
  title: string;
  /** Its cards, top to bottom. */
  cards: readonly T[];
  /** How many it should hold. It still takes more, and its count turns the error colour. */
  limit?: number;
}

/** What was moved, and where to. */
export interface BoardMove {
  /** The card's key. */
  card: string;
  /** The id of the column it left. */
  from: string;
  /** The id of the column it's in now. */
  to: string;
  /** Its place there, from 0. */
  index: number;
}

/** What it says, for translating. Each one you leave out keeps its default. */
export interface BoardLabels {
  /** How a card is described to screen readers. Default "card". */
  card?: string;
  /** How to move a card, read with it. */
  help?: string;
  /** Read after `help` when `onOpen` is given. */
  openHelp?: string;
  /** Said when a card is lifted by key. */
  lifted?: (name: string, column: string, place: number, count: number) => string;
  /** Said as it moves by key. Default "Paint the gate, Doing, 2 of 4". */
  moved?: (name: string, column: string, place: number, count: number) => string;
  /** Said when it's put down. */
  dropped?: (name: string, column: string, place: number, count: number) => string;
  /** Said when it goes back to where it was. */
  returned?: (name: string, column: string, place: number, count: number) => string;
  /** Said when `onChange` leaves the board as it was. */
  refused?: (name: string, column: string, place: number, count: number) => string;
  /** The button under a column. Default "Add". */
  add?: string;
  /** That button's name for screen readers. Default "Add to Doing". */
  addTo?: (column: string) => string;
  /** The number beside a title. Default "3", or "3/4" with a limit. */
  count?: (count: number, limit?: number) => string;
  /** The number's name for screen readers. Default "3 cards, limit 4". */
  countName?: (count: number, limit?: number) => string;
  /** Shown in an empty column, unless you give `empty`. Default "Nothing here". */
  empty?: string;
  /** Names the field a new card is written in, and lies in it. Default "What needs doing?". */
  write?: string;
  /** Said when a written card is kept. Default "Added to Doing: Paint the gate". */
  added?: (text: string, column: string) => string;
}

export interface BoardProps<T> extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** The columns, in order, each with its cards. */
  columns: readonly BoardColumn<T>[];
  /** Called with the new columns when a card is moved. Leave `columns` as they were and the card goes home. */
  onColumnsChange: (columns: BoardColumn<T>[], move: BoardMove) => void;
  /** A stable key for a card, unique across the whole board. Text or a number; it comes back as text. */
  keyOf: (card: T) => Key;
  /** A card's name, for screen readers. */
  nameOf: (card: T) => string;
  /** Draws what's on a card. */
  children: (card: T) => ReactNode;
  /** The board's name for screen readers, such as "Spring jobs". */
  label: string;
  /** Shows "Add" under each column, and is called with that column's id. */
  onAdd?: (column: string) => void;
  /**
   * Shows "Add" under each column, which opens an empty card to write on. Called with what was written, once for each
   * line pasted. Wins over `onAdd`.
   */
  onWrite?: (text: string, column: string) => void;
  /** Called when a card is pressed, or Enter is pressed on it. */
  onOpen?: (card: T) => void;
  /** Shown in a column with no cards. Default: `words.empty`. */
  empty?: ReactNode;
  labels?: BoardLabels;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
