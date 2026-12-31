import type { Every, PlanId, Role } from "./types";

export interface Plan {
  id: PlanId;
  name: string;
  blurb: string;
  /** A month, in pence. A year costs ten of them. */
  price: number;
  seats: number;
  points: string[];
}

export const plans: readonly Plan[] = [
  {
    id: "solo",
    name: "Solo",
    blurb: "For working alone",
    price: 900,
    seats: 1,
    points: ["3 invoices a month", "Email help"],
  },
  {
    id: "team",
    name: "Team",
    blurb: "For a small team",
    price: 2900,
    seats: 10,
    points: ["As many invoices as you like", "Roles for each person", "Help the same day"],
  },
  {
    id: "studio",
    name: "Studio",
    blurb: "For several teams",
    price: 7900,
    seats: 50,
    points: ["Everything in Team", "A person to call"],
  },
];
export const trialDays = 14;

export const planOf = (id: PlanId): Plan => plans.find((plan) => plan.id === id) ?? plans[0];
export const priceOf = (id: PlanId, every: Every): number => planOf(id).price * (every === "year" ? 10 : 1);

const locale = "en-GB";
/** Pence as money, without needless noughts. */
export const money = (pence: number): string =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: pence % 100 ? 2 : 0,
  }).format(pence / 100);
export const dayText = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const roles: readonly { id: Role; name: string; can: string }[] = [
  { id: "owner", name: "Owner", can: "Everything, and the bill" },
  { id: "admin", name: "Admin", can: "Invites people and changes settings" },
  { id: "member", name: "Member", can: "Works on invoices" },
];
export const roleName = (role: Role): string => roles.find(({ id }) => id === role)?.name ?? role;
