// Which folders are open. One that comes to hold the current page opens itself.
import { useState } from "react";
import { currentFolders } from "./tree";
import type { SidebarGroup } from "./types";

export interface Folders {
  open: ReadonlySet<string>;
  toggle: (id: string) => void;
}

export function useFolders(groups: readonly SidebarGroup[]): Folders {
  const current = currentFolders(groups);
  const key = JSON.stringify(current);
  const [state, setState] = useState(() => ({ key, open: new Set(current) }));
  if (state.key !== key) setState({ key, open: new Set([...state.open, ...current]) });

  const toggle = (id: string): void =>
    setState((was) => {
      const open = new Set(was.open);
      if (!open.delete(id)) open.add(id);
      return { ...was, open };
    });
  return { open: state.open, toggle };
}
