// The rows of the list, and those that are a whole filter or lead on to a search.
import { toggled } from "./draft";
import { offerKey, type Offer } from "./offers";
import { write, type Tongue } from "./sentence";
import type { Filter, FilterField, FilterVerb } from "./types";
import type { Store } from "./use-filters";
import { freshId, listOf } from "./verbs";

export interface Row {
  id: string;
  label: string;
  field?: FilterField;
  count?: number;
  /** Undefined where nothing can be chosen, only gone on with. */
  isChosen?: boolean;
  /** More steps follow. */
  goesOn?: boolean;
  act: () => void;
}

interface Hands {
  store: Store;
  tongue: Tongue;
  close: () => void;
  onLook: (field: FilterField, is: FilterVerb, text: string) => void;
}

export function offerRow(offer: Exclude<Offer, { kind: "field" }>, { store, tongue, close, onLook }: Hands): Row {
  const { field, is } = offer;
  if (offer.kind === "look")
    return {
      id: offerKey(offer),
      label: tongue.labels.lookIn(offer.text, field.label),
      field,
      goesOn: true,
      act: () => onLook(field, is, offer.text),
    };
  const { value } = offer;
  const isChoice = field.kind === "choice";
  // A choice adds to the one there is. There's only one yes or no.
  const isThere = (one: Filter): boolean => one.field === field.id && (isChoice ? one.is === is : field.kind === "yes");
  const first = listOf(value).map(String).at(0) ?? "";
  return {
    id: offerKey(offer),
    label: write({ field: field.id, is, value }, field, tongue).whole,
    field,
    isChosen: isChoice && store.filters.some((one) => isThere(one) && listOf(one.value).includes(first)),
    act: () => {
      const all = store.base();
      const there = all.find(isThere);
      const next = isChoice ? toggled(there?.value, first) : value;
      if (there && isChoice && listOf(next).length === 0) store.remove(there);
      else store.put({ id: there?.id ?? freshId(field.id, all), field: field.id, is, value: next }, all.length);
      close();
    },
  };
}
