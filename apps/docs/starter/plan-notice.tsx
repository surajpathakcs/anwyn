"use client";

import { usePathname } from "next/navigation";
import { useCallback } from "react";
import Link from "next/link";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import "anwyn/alert.css";
import "anwyn/button.css";
import { api } from "@/account/api";
import { base as account, product } from "@/account/base";
import { useAccount } from "@/account/session";
import type { Billing } from "@/account/types";
import { awayText, dayFrom, daysBetween, dayText } from "./amounts";
import { settings } from "./base";
import { canChange } from "./rules";
import { useLoad } from "./use-load";

interface Words {
  title: string;
  text: string;
  bad?: boolean;
}
function wordsFor({ plan, status, until, card }: Billing, isOwner: boolean): Words | null {
  const ask = "Only an owner can see to it, so let them know.";
  if (status === "past-due") {
    const title = isOwner ? "Your last payment didn’t go through" : "The last payment for your plan didn’t go through";
    return {
      title,
      text: `${canChange({ plan, status, until }) ? `Everything still works until ${dayText(until)}, but nobody new can join.` : "Until it’s paid you can look, but not change anything."} ${isOwner ? "" : ask}`.trim(),
      bad: true,
    };
  }
  if (status === "ended") {
    return {
      title: "Your plan has ended",
      text: `You can look, but not change anything. ${isOwner ? "Choose one to carry on. Nothing is deleted." : ask}`,
    };
  }
  // Nobody else is told whether there's a card, so for them there is nothing to say.
  if (isOwner && status === "trial" && !card && daysBetween(dayFrom(), until) <= 3) {
    return { title: `Your trial ends ${awayText(until)}`, text: `Choose a plan to keep ${product.name}.` };
  }
  return null;
}

/**
 * Says when there is something about the plan to see to, and gives an owner the way to it. It asks again after they've
 * been to Billing.
 */
export function PlanNotice() {
  const { session } = useAccount();
  const isOwner = session?.role === "owner";
  const isThere = usePathname() === `${settings}/billing`;
  const load = useCallback(
    () => (isThere ? Promise.resolve({ ok: true as const, data: null }) : api.getBilling()),
    [isThere],
  );
  const { data } = useLoad<Billing | null>(load);
  const words = data && !isThere ? wordsFor(data, isOwner) : null;
  if (!data || !words) return null;
  const to = data.status === "past-due" ? `${settings}/billing` : `${account}/plans`;
  return (
    <Alert
      className="mb-8"
      tone={words.bad ? "bad" : "info"}
      title={words.title}
      action={
        isOwner ? (
          <Button as={Link} href={to} variant="soft">
            {data.status === "past-due" ? "See to it" : "Choose a plan"}
          </Button>
        ) : undefined
      }
    >
      {words.text}
    </Alert>
  );
}
