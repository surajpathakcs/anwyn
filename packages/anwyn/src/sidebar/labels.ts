/** The words the Sidebar says by itself. */
export interface SidebarLabels {
  /** The phone's button. Default "Open menu". */
  open: string;
  /** The drawer's button. Default "Close menu". */
  close: string;
  /** Said of a folded folder that holds the current item. Default "holds the current page". */
  holds: string;
}

export const LABELS: SidebarLabels = { open: "Open menu", close: "Close menu", holds: "holds the current page" };
