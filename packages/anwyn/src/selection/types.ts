import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

export interface SelectionAction {
  /** Names the action among the others. */
  id: string;
  /** What its button says. */
  label: string;
  /** Drawn before the label, and alone where there is no room for words. */
  icon?: ReactNode;
  /** Called with the picked keys, in the order they were picked. */
  onSelect: (keys: string[]) => void;
  /** For what can't be taken back: its button is red. Default false. */
  danger?: boolean;
}

export interface SelectionProps<T> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The things to pick from, in order. */
  items: readonly T[];
  /** A key of its own for each item. Text or a number; it comes back as text. */
  keyOf: (item: T) => Key;
  /** An item's name for screen readers. */
  nameOf: (item: T) => string;
  /** The group's name for screen readers, such as "Photos". */
  label: string;
  /** What can be done to the picked items. */
  actions: readonly SelectionAction[];
  /** Draws an item. Keep links and buttons out of it: the whole of it is one checkbox. */
  children: (item: T, picked: boolean) => ReactNode;
  /** The picked keys, if you keep track of them yourself. */
  selected?: readonly string[];
  /** The keys to start with. Default: none. */
  defaultSelected?: readonly string[];
  /** Called with all the picked keys, in the order they were picked, when they change. */
  onSelectedChange?: (keys: string[]) => void;
  /** The small picture that flies to the pile. Default: a card with the first letter of the item's name. */
  thumb?: (item: T) => ReactNode;
  /** How many items lie side by side. Default: as many as fit. */
  columns?: number;
  /** Says how many are picked. Default: `${n} selected`. */
  countOf?: (n: number) => string;
  /** Name of the button that clears the selection. Default "Clear selection". */
  clearLabel?: string;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
