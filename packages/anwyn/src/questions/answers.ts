// What has been answered. Pure.
import type { Answers, Question } from "./types";

export interface Given {
  values: readonly string[];
  /** Own words. Kept while another answer is chosen. */
  words: string;
  /** Whether they're part of the answer. */
  own: boolean;
}
export type Book = Readonly<Record<string, Given | undefined>>;

const EMPTY: Given = { values: [], words: "", own: false };
export const givenOf = (book: Book, id: string): Given => (Object.hasOwn(book, id) ? book[id] : undefined) ?? EMPTY;
const put = (book: Book, id: string, given: Given): Book => ({ ...book, [id]: given });

/** Chooses one, or with `many` adds it or takes it away. */
export function pick(book: Book, { id, multiple }: Question, value: string): Book {
  const given = givenOf(book, id);
  if (!multiple) return put(book, id, { ...given, values: [value], own: false });
  const values = given.values.includes(value) ? given.values.filter((v) => v !== value) : [...given.values, value];
  return put(book, id, { ...given, values });
}

/** Own words are chosen, or with `many` put aside. */
export function pickOwn(book: Book, { id, multiple }: Question, own = true): Book {
  const given = givenOf(book, id);
  return put(book, id, { ...given, values: multiple ? given.values : [], own });
}

/** Writing chooses them. With `many`, an empty field is no answer. */
export function write(book: Book, item: Question, words: string): Book {
  const next = pickOwn(book, item, !item.multiple || words.trim() !== "");
  return put(next, item.id, { ...givenOf(next, item.id), words });
}

/** The answer in the order of the options. One whose option has gone doesn't count. */
export function answerOf(book: Book, { id, options, other }: Question): string[] {
  const { values, words, own } = givenOf(book, id);
  const chosen = options.map(({ value }) => value).filter((value) => values.includes(value));
  return other && own && words.trim() !== "" ? [...chosen, words.trim()] : chosen;
}

/** The same in words to read. */
export function readable(book: Book, item: Question): string[] {
  const { values } = givenOf(book, item.id);
  const chosen = item.options.filter(({ value }) => values.includes(value));
  return [...chosen.map(({ label }) => label), ...answerOf(book, item).slice(chosen.length)];
}

export const isMissing = (book: Book, item: Question): boolean => !item.optional && answerOf(book, item).length === 0;

export const allAnswers = (book: Book, items: readonly Question[]): Answers =>
  Object.fromEntries(items.map((item) => [item.id, answerOf(book, item)]));
