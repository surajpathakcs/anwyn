// The words of your site. The tour and its pictures are in pictures.tsx, and the opening in components/sections/hero-product.tsx.
import { base as account } from "@/account/base";
import { plans, trialDays } from "@/account/plans";
import type { FooterList } from "@/sections/footer";
import type { PricingPlan } from "@/sections/pricing";
import type { Question } from "@/sections/questions";
import { helpEmail, home, pricing } from "./base";

export const about =
  "Send an invoice in a minute. If it goes quiet, we write the polite reminder so you don’t have to.";
export const slogan = "Get paid without asking twice";

export const menu = [
  { id: "tour", label: "How it works", href: `${home}#tour` },
  { id: "pricing", label: "Pricing", href: pricing },
  { id: "questions", label: "Questions", href: `${home}#questions` },
];
export const lists: FooterList[] = [
  { title: "Product", links: menu.map(({ label, href }) => ({ name: label, href })) },
  {
    title: "You and us",
    links: [
      { name: "Sign in", href: account },
      { name: "Write to a person", href: `mailto:${helpEmail}` },
    ],
  },
];

/** The same plans that people choose from once they're in, so the two never disagree. */
export const pricingPlans: PricingPlan[] = plans.map(({ id, name, blurb, price, seats, points }) => ({
  name,
  for: `${blurb}.`,
  monthly: price / 100,
  // A year costs ten months.
  yearly: (price * 10) / 100,
  gets: [seats === 1 ? "1 person" : `Up to ${String(seats)} people`, ...points],
  ask: `Try it free for ${String(trialDays)} days`,
  main: id === "team",
}));

export const questions: Question[] = [
  {
    id: "late",
    title: "What if a client still doesn’t pay?",
    content:
      "You see who is late, and by how much. Send another reminder, or pick up the phone. That part stays yours.",
  },
  {
    id: "words",
    title: "Can I change what the reminders say?",
    content: "Yes, every word. Change it once and each reminder after that uses yours.",
  },
  {
    id: "mistake",
    title: "What if I send a reminder by mistake?",
    content:
      "You can take it back in the moments after. And we never remind someone who has paid, or anyone twice in a day.",
  },
  {
    id: "team",
    title: "Can other people in my company use it?",
    content:
      "Invite them by email. Members work on invoices, admins can also invite people, and the owner looks after the plan.",
  },
];
export const pricingQuestions: Question[] = [
  {
    id: "card",
    title: "Do I need a card to try it?",
    content: `No. You have ${String(trialDays)} days free, and we ask for a card only when you choose to stay.`,
  },
  {
    id: "change",
    title: "Can I change plan later?",
    content: "Whenever you like, up or down, as long as the plan has room for everyone in your team.",
  },
  {
    id: "stop",
    title: "How do I stop?",
    content: "Under Billing, in two presses. What you’ve paid for keeps working until it runs out.",
  },
];

export const help = {
  hello: "Ask about invoices, reminders or your plan.",
  suggestions: ["How do I change a reminder?", "How long is the trial?"],
};
