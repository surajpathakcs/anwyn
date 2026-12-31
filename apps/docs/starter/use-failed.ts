"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "anwyn/toast";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import type { Result } from "@/account/types";
import { settings } from "./base";

type Fail = Extract<Result, { ok: false }>;
/** Whether it's the plan that stands in the way. */
export const isPlan = (answer: Fail): boolean => "isPlan" in answer;

/** Says what didn't work, and why. If it's the plan, an owner gets the way to Billing. Nobody else could do a thing there. */
export function useFailed(): (title: string, answer: Fail) => void {
  const { session } = useAccount();
  const router = useRouter();
  const isOwner = session?.role === "owner";
  return useCallback(
    (title, answer) => {
      const isTheirs = isPlan(answer) && isOwner;
      toast.failed(title, {
        text: isPlan(answer) && !isOwner ? `${answer.message ?? ""} An owner can see to it.` : answer.message,
        action: isTheirs ? { label: "Open Billing", onPress: () => router.push(`${settings}/billing`) } : undefined,
      });
    },
    [isOwner, router],
  );
}
