import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** Something the text stands on. */
export interface Source {
  id: string;
  title: string;
  /** Where to read it. */
  href?: string;
  /** Who it's from. Default: the address's own name, like "calmac.co.uk". */
  site?: string;
  /** The very words the text stands on. */
  text?: string;
  /** The address of a small picture. */
  picture?: string;
}

/** The words Sources says itself. */
export interface SourceLabels {
  /** A number's name. Default "Source 2: Winter timetable". */
  cite?: (numbers: string, titles: readonly string[]) => string;
  /** A number whose source isn't there. Default "Source not found". */
  missing?: string;
  previous?: string;
  next?: string;
  /** Which one of several is shown. Default "1 of 3". */
  place?: (at: number, count: number) => string;
  /** The list's name. Default "Sources". */
  list?: string;
}

/** Props of Sources. */
export interface SourcesProps extends ComponentPropsWithRef<"div"> {
  /** What may be cited, in any order. More may come while the text streams in. */
  items: readonly Source[];
  /** The words it says itself, in your language. */
  labels?: SourceLabels;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}

/** Props of Cite: the `id` of one source, or the `ids` of several. */
export type CiteProps = Omit<ComponentPropsWithRef<"button">, "id" | "children" | "type"> &
  ({ id: string; ids?: undefined } | { ids: readonly string[]; id?: undefined });

/** Props of SourceList. */
export type SourceListProps = Omit<ComponentPropsWithRef<"ol">, "children">;
