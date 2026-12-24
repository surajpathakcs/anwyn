// Whether the drawer is open, and whether it's still on the page while it leaves.
import { useState } from "react";

export interface DrawerState {
  open: boolean;
  here: boolean;
  set: (open: boolean) => void;
  gone: () => void;
}

export function useDrawer(
  narrow: boolean,
  given: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
): DrawerState {
  const [own, setOwn] = useState(false);
  const wanted = given ?? own;
  const open = narrow && wanted;
  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);
  // Room for the column again: the drawer goes at once.
  const [was, setWas] = useState(narrow);
  if (was !== narrow) {
    setWas(narrow);
    if (!narrow) {
      setHere(false);
      setOwn(false);
    }
  }
  const set = (next: boolean): void => {
    if (given === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  return { open, here: here && narrow, set, gone: () => setHere(false) };
}
