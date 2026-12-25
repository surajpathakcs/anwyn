// What yes and no do, and how long yes takes.
import { useEffect, useRef, useState } from "react";
import { store } from "./store";
import type { ConfirmOptions } from "./types";

/** How long `onConfirm` runs before there is a way out (ms). */
const SLOW = 8000;

export function useAnswer(id: number, options: ConfirmOptions, failed: string, settle: (yes: boolean) => void) {
  const [state, setState] = useState<"asking" | "busy" | "slow">("asking");
  const [error, setError] = useState("");
  const busy = useRef(false);
  const done = useRef(false);

  useEffect(() => {
    if (state !== "busy") return;
    const timer = setTimeout(() => setState("slow"), SLOW);
    return () => clearTimeout(timer);
  }, [state]);

  const finish = (yes: boolean): void => {
    if (done.current) return;
    done.current = true;
    settle(yes);
  };

  return {
    state,
    error,
    busy,
    done,
    /** No. Not while yes is under way, unless that has gone on too long. */
    no: (): void => {
      if (!busy.current || state === "slow") finish(false);
    },
    yes: async (): Promise<void> => {
      if (busy.current || done.current) return;
      if (!options.onConfirm) {
        finish(true);
        return;
      }
      busy.current = true;
      store.busy(id, true);
      setState("busy");
      setError("");
      try {
        await options.onConfirm();
      } catch (reason) {
        busy.current = false;
        store.busy(id, false);
        setState("asking");
        const why = reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "";
        setError(why || failed);
        return;
      }
      finish(true);
    },
  };
}
