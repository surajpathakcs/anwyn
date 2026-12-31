"use client";

import { useCallback } from "react";
import { toast } from "anwyn/toast";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import { remind, takeBack } from "./data";
import { useFailed } from "./use-failed";

/** How long there is to take one back, in milliseconds. */
const UNDO = 10_000;

/**
 * Sends reminders, says how many, and offers to take them back. It rejects if none could be sent, so the button that
 * was pressed shows that too.
 */
export function useRemind(onChange: () => void): (ids: readonly string[]) => Promise<void> {
  const { ask } = useAccount();
  const failed = useFailed();
  return useCallback(
    async (ids) => {
      const answer = await ask(() => remind(ids));
      if (!answer.ok) {
        failed("No reminder was sent", answer);
        throw new Error("No reminder was sent");
      }
      const { before } = answer.data;
      const left = ids.length - before.length;
      onChange();
      if (before.length === 0) {
        toast("Nobody to remind", { text: "What you chose isn’t late, or was reminded today." });
        return;
      }
      const undo = async (): Promise<void> => {
        const undone = await ask(() => takeBack(before));
        if (undone.ok) toast("Taken back", { text: "Nobody was written to." });
        else toast.failed("It couldn’t be taken back", { text: undone.message });
        onChange();
      };
      toast.done(before.length === 1 ? `Reminding ${before[0].client}` : `Sending ${String(before.length)} reminders`, {
        text:
          left > 0
            ? `${left === 1 ? "One was" : `${String(left)} were`} left out: not late, or reminded today.`
            : undefined,
        action: { label: "Undo", onPress: () => void undo() },
        time: UNDO,
      });
    },
    [ask, failed, onChange],
  );
}
