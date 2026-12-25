import { warnOnce } from "../internal/dev";
import { store } from "./store";
import type { ConfirmOptions } from "./types";

/**
 * Asks, and resolves true for yes. One question at a time; the others wait their turn, except one asked while another's
 * `onConfirm` runs, which goes on top of it.
 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  if (typeof document === "undefined") return Promise.resolve(false);
  const answer = store.ask(options);
  // A <Confirmer /> lower in the same render hasn't arrived yet, so look again in a moment.
  setTimeout(() => {
    if (!store.attended()) warnOnce("confirm-alone", "confirm() is waiting for a <Confirmer /> in the page.");
  });
  return answer;
}
